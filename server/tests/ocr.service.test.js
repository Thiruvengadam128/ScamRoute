import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import {
  access,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import sharp from 'sharp'

process.env.JWT_SECRET ??= randomBytes(32).toString('hex')
process.env.AI_ENABLED ??= 'false'

const { createOcrService, ocrService } = await import(
  '../src/services/ocr/ocr.service.js'
)
const { config } = await import('../src/config/env.js')

async function createLanguageDirectory() {
  const directory = await mkdtemp(join(tmpdir(), 'scamroute-ocr-test-'))
  await Promise.all(
    ['eng', 'tam'].map((language) =>
      writeFile(join(directory, `${language}.traineddata`), Buffer.alloc(2048)),
    ),
  )
  return directory
}

async function createPng() {
  return sharp({
    create: {
      width: 100,
      height: 60,
      channels: 3,
      background: '#ffffff',
    },
  })
    .png()
    .toBuffer()
}

function imageFile(buffer, mimetype = 'image/png') {
  return { buffer, mimetype, originalname: 'screenshot.png' }
}

async function withLanguageDirectory(callback) {
  const directory = await createLanguageDirectory()
  try {
    await callback(directory)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}

test('selects English and Tamil local models and terminates each worker', async () => {
  const buffer = await createPng()

  await withLanguageDirectory(async (tessdataDir) => {
    const recognizedModels = []
    const service = createOcrService({
      tessdataDir,
      workerFactory: async (languageCode, _oem, options) => {
        options.logger({ status: 'recognizing text', progress: 0.5 })
        return {
          async recognize(processedImage) {
            assert.ok(Buffer.isBuffer(processedImage))
            assert.notEqual(processedImage, buffer)
            return {
              data: {
                text: languageCode === 'eng' ? 'A reviewed test message.' : 'வணக்கம்',
                confidence: 87.6,
              },
            }
          },
          async terminate() {
            recognizedModels.push(languageCode)
          },
        }
      },
    })

    for (const [language, model, expectedText] of [
      ['en', 'eng', 'A reviewed test message.'],
      ['ta', 'tam', 'வணக்கம்'],
    ]) {
      const progress = []
      const result = await service.extractText({
        file: imageFile(buffer),
        language,
        onProgress: (event) => progress.push(event),
      })
      assert.equal(result.extractedText, expectedText)
      assert.equal(result.language, language)
      assert.equal(result.confidence, 88)
      assert.equal(result.engine, 'tesseract.js')
      assert.ok(progress.some((event) => event.stage === 'recognizing'))
      assert.equal(progress.at(-1).progress, 100)
      assert.equal(recognizedModels.at(-1), model)
    }

    assert.deepEqual(
      (await readdir(tessdataDir)).sort(),
      ['eng.traineddata', 'tam.traineddata'],
    )
  })
})

test('accepts JPEG screenshots and bounds extracted text with review warnings', async () => {
  const jpeg = await sharp(await createPng()).jpeg().toBuffer()
  await withLanguageDirectory(async (tessdataDir) => {
    const service = createOcrService({
      tessdataDir,
      workerFactory: async () => ({
        async recognize() {
          return {
            data: {
              text: 'x'.repeat(6001),
              confidence: 12,
            },
          }
        },
        async terminate() {},
      }),
    })
    const result = await service.extractText({
      file: imageFile(jpeg, 'image/jpeg'),
      language: 'en',
    })
    assert.equal(result.extractedText.length, 6000)
    assert.equal(result.truncated, true)
    assert.equal(result.confidence, 12)
    assert.equal(result.warnings.length, 2)
  })
})

test('rejects empty, oversized, mismatched, and unreadable image uploads', async () => {
  const service = createOcrService({ tessdataDir: tmpdir() })

  await assert.rejects(
    service.extractText({ file: null, language: 'en' }),
    { code: 'IMAGE_REQUIRED' },
  )
  await assert.rejects(
    service.extractText({
      file: imageFile(Buffer.alloc(5 * 1024 * 1024 + 1)),
      language: 'en',
    }),
    { code: 'IMAGE_TOO_LARGE' },
  )
  await assert.rejects(
    service.extractText({
      file: imageFile(await createPng(), 'image/jpeg'),
      language: 'en',
    }),
    { code: 'INVALID_IMAGE_TYPE' },
  )
  await assert.rejects(
    service.extractText({
      file: imageFile(await createPng()),
      language: 'toString',
    }),
    { code: 'INVALID_OCR_LANGUAGE' },
  )
  await assert.rejects(
    service.extractText({
      file: imageFile(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
      language: 'en',
    }),
    { code: 'UNREADABLE_IMAGE' },
  )
})

test('reports missing language data without starting a worker', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'scamroute-ocr-empty-'))
  try {
    const service = createOcrService({
      tessdataDir: directory,
      workerFactory: async () => {
        assert.fail('A worker must not start without local language data.')
      },
    })
    await assert.rejects(
      service.extractText({
        file: imageFile(await createPng()),
        language: 'ta',
      }),
      { code: 'OCR_LANGUAGE_DATA_MISSING' },
    )
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('terminates the worker on no-text and timeout failures', async () => {
  const buffer = await createPng()
  await withLanguageDirectory(async (tessdataDir) => {
    let terminated = 0
    const noTextService = createOcrService({
      tessdataDir,
      workerFactory: async () => ({
        async recognize() {
          return { data: { text: '   ', confidence: 0 } }
        },
        async terminate() {
          terminated += 1
        },
      }),
    })
    await assert.rejects(
      noTextService.extractText({ file: imageFile(buffer), language: 'en' }),
      { code: 'OCR_NO_TEXT' },
    )
    assert.equal(terminated, 1)

    const timeoutService = createOcrService({
      tessdataDir,
      timeoutMs: 10,
      workerFactory: async () => ({
        recognize() {
          return new Promise(() => {})
        },
        async terminate() {
          terminated += 1
        },
      }),
    })
    await assert.rejects(
      timeoutService.extractText({ file: imageFile(buffer), language: 'en' }),
      { code: 'OCR_TIMEOUT' },
    )
    assert.equal(terminated, 2)
  })
})

test('recognizes English and Tamil sample screenshots when language data is installed', async (t) => {
  try {
    await Promise.all(
      ['eng', 'tam'].map((language) =>
        access(join(config.ocr.tessdataDir, `${language}.traineddata`)),
      ),
    )
  } catch {
    t.skip('Run npm run download:ocr-data to enable live OCR sample tests.')
    return
  }

  const englishImage = await readFile(
    new URL('./fixtures/ocr-english.png', import.meta.url),
  )
  const tamilImage = await readFile(
    new URL('./fixtures/ocr-tamil.png', import.meta.url),
  )

  const englishResult = await ocrService.extractText({
    file: imageFile(englishImage),
    language: 'en',
  })
  const tamilResult = await ocrService.extractText({
    file: imageFile(tamilImage),
    language: 'ta',
  })

  assert.match(englishResult.extractedText, /Your bank account needs review/u)
  assert.match(tamilResult.extractedText, /வணக்கம்/u)
  assert.ok(englishResult.confidence >= 50)
  assert.ok(tamilResult.confidence >= 50)
})
