import { ocrService } from '../services/ocr/ocr.service.js'
import { ApiError } from '../utils/ApiError.js'

function writeEvent(res, event) {
  if (!res.destroyed && !res.writableEnded) {
    res.write(`${JSON.stringify(event)}\n`)
  }
}

function startProgressStream(res) {
  res.status(200)
  res.set({
    'Cache-Control': 'no-store',
    'Content-Type': 'application/x-ndjson; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
  })
  res.flushHeaders()
}

export async function extractImageText(req, res, next) {
  if (!req.file) {
    return next(
      new ApiError(400, 'IMAGE_REQUIRED', 'Choose a PNG or JPEG screenshot to continue.'),
    )
  }

  let streamStarted = false

  try {
    const result = await ocrService.extractText({
      file: req.file,
      language: req.body.language,
      onProgress: (progress) => {
        if (!streamStarted) {
          startProgressStream(res)
          streamStarted = true
        }
        writeEvent(res, { type: 'progress', ...progress })
      },
    })
    if (!streamStarted) {
      startProgressStream(res)
      streamStarted = true
    }
    writeEvent(res, { type: 'result', data: result })
    res.end()
  } catch (error) {
    if (!streamStarted && !res.headersSent) {
      return next(error)
    }
    const safeError =
      error instanceof ApiError
        ? error
        : new ApiError(500, 'OCR_FAILED', 'Text extraction failed.')
    writeEvent(res, {
      type: 'error',
      error: {
        code: safeError.code,
        message: safeError.message,
        requestId: req.id,
      },
    })
    res.end()
  }
}
