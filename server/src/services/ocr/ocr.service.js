import { access, stat } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'
import { createWorker, OEM } from 'tesseract.js'
import { config } from '../../config/env.js'
import { ApiError } from '../../utils/ApiError.js'
import {
  languageCodes,
  MAX_CONCURRENT_OCR_JOBS,
  MAX_IMAGE_PIXELS,
} from './ocr.constants.js'
import { validateImageFile } from './imageValidation.js'

const MAX_EXTRACTED_CHARS = 6000

async function ensureLanguageData(tessdataDir, languageCode) {
  const languageFile = join(tessdataDir, `${languageCode}.traineddata`)
  try {
    await access(languageFile)
    const fileInfo = await stat(languageFile)
    if (!fileInfo.isFile() || fileInfo.size < 1024) {
      throw new ApiError(
        503,
        'OCR_LANGUAGE_DATA_MISSING',
        `The ${languageCode} OCR language data is missing or invalid. Run npm run download:ocr-data.`,
      )
    }
  } catch (error) {
    if (error instanceof ApiError) {
      throw error
    }
    if (error?.code === 'ENOENT') {
      throw new ApiError(
        503,
        'OCR_LANGUAGE_DATA_MISSING',
        `The ${languageCode} OCR language data is not installed. Run npm run download:ocr-data.`,
      )
    }
    throw error
  }
}

async function preprocessImage(buffer) {
  const options = {
    failOn: 'error',
    limitInputPixels: MAX_IMAGE_PIXELS,
  }

  try {
    const metadata = await sharp(buffer, options).metadata()
    if (
      !metadata.width ||
      !metadata.height ||
      metadata.width * metadata.height > MAX_IMAGE_PIXELS
    ) {
      throw new ApiError(
        413,
        'IMAGE_DIMENSIONS_TOO_LARGE',
        'The image dimensions exceed the supported limit.',
      )
    }

    return await sharp(buffer, options)
      .rotate()
      .resize({
        width: 3200,
        height: 3200,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .greyscale()
      .normalize()
      .png()
      .toBuffer()
  } catch (error) {
    if (error instanceof ApiError) {
      throw error
    }
    throw new ApiError(
      400,
      'UNREADABLE_IMAGE',
      'The image is damaged or could not be decoded. Choose a clear PNG or JPEG screenshot.',
    )
  }
}

function progressValue(status, progress) {
  const normalizedProgress = Number.isFinite(progress)
    ? Math.max(0, Math.min(1, progress))
    : 0
  const isRecognizing = status === 'recognizing text'
  return Math.round(
    isRecognizing
      ? 40 + normalizedProgress * 60
      : normalizedProgress * 40,
  )
}

export function createOcrService({
  workerFactory = createWorker,
  tessdataDir = config.ocr.tessdataDir,
  timeoutMs = config.ocr.timeoutMs,
} = {}) {
  let activeJobs = 0

  return Object.freeze({
    async extractText({ file, language, onProgress }) {
      validateImageFile(file)
      const languageCode = Object.hasOwn(languageCodes, language)
        ? languageCodes[language]
        : null
      if (!languageCode) {
        throw new ApiError(400, 'INVALID_OCR_LANGUAGE', 'Choose English or Tamil for OCR.')
      }
      if (activeJobs >= MAX_CONCURRENT_OCR_JOBS) {
        throw new ApiError(
          503,
          'OCR_BUSY',
          'OCR is busy. Wait a moment and try again.',
        )
      }

      activeJobs += 1
      let worker
      let workerTerminated = false
      let timedOut = false
      let timeoutHandle
      let latestProgress = 0

      const terminateWorker = async () => {
        if (worker && !workerTerminated) {
          workerTerminated = true
          await worker.terminate()
        }
      }

      try {
        const processedImage = await preprocessImage(file.buffer)
        await ensureLanguageData(tessdataDir, languageCode)

        const workerPromise = workerFactory(languageCode, OEM.LSTM_ONLY, {
          langPath: tessdataDir,
          gzip: false,
          cacheMethod: 'none',
          logger(message) {
            if (typeof onProgress === 'function') {
              latestProgress = Math.max(
                latestProgress,
                progressValue(message.status, message.progress),
              )
              onProgress({
                stage: message.status === 'recognizing text' ? 'recognizing' : 'preparing',
                progress: latestProgress,
              })
            }
          },
        })
        const processingPromise = (async () => {
          worker = await workerPromise
          if (timedOut) {
            await terminateWorker()
            throw new ApiError(
              504,
              'OCR_TIMEOUT',
              'Text extraction took too long. Try a smaller or clearer screenshot.',
            )
          }
          return worker.recognize(processedImage)
        })()
        const timeoutPromise = new Promise((_, reject) => {
          timeoutHandle = setTimeout(() => {
            timedOut = true
            reject(
              new ApiError(
                504,
                'OCR_TIMEOUT',
                'Text extraction took too long. Try a smaller or clearer screenshot.',
              ),
            )
          }, timeoutMs)
        })
        const recognition = await Promise.race([
          processingPromise,
          timeoutPromise,
        ])
        const recognizedText = recognition.data.text.trim()
        if (!recognizedText) {
          throw new ApiError(
            422,
            'OCR_NO_TEXT',
            'No readable text was found. Try a clearer screenshot with larger text.',
          )
        }
        const extractedText = recognizedText.slice(0, MAX_EXTRACTED_CHARS)
        if (!Number.isFinite(recognition.data.confidence)) {
          throw new ApiError(
            422,
            'OCR_FAILED',
            'Text extraction returned invalid confidence data.',
          )
        }

        const confidence = Math.round(
          Math.max(0, Math.min(100, recognition.data.confidence)),
        )
        const warnings = []
        if (confidence < 50) {
          warnings.push(
            'OCR confidence is low. Review and correct the extracted text before analysis.',
          )
        }
        if (recognizedText.length > MAX_EXTRACTED_CHARS) {
          warnings.push(
            'Extracted text was limited to 6000 characters. Review the text before analysis.',
          )
        }
        if (typeof onProgress === 'function') {
          onProgress({ stage: 'complete', progress: 100 })
        }

        return {
          extractedText,
          language,
          confidence,
          warnings,
          truncated: recognizedText.length > MAX_EXTRACTED_CHARS,
          engine: 'tesseract.js',
        }
      } catch (error) {
        if (error instanceof ApiError) {
          throw error
        }
        throw new ApiError(
          422,
          'OCR_FAILED',
          'Text extraction failed. Try another clear PNG or JPEG screenshot.',
        )
      } finally {
        clearTimeout(timeoutHandle)
        await terminateWorker()
        activeJobs -= 1
      }
    },
  })
}

export const ocrService = createOcrService()
