import { getAccessToken } from './authToken.js'

const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim()
const API_BASE_URL =
  configuredApiBaseUrl ||
  (import.meta.env.DEV ? 'http://localhost:5000' : '')

const apiNotConfiguredMessage =
  'The ScamRoute API URL is missing from this production build. Set VITE_API_BASE_URL and rebuild the frontend.'

export async function apiRequest(path, options = {}) {
  if (!API_BASE_URL) {
    throw new Error(apiNotConfiguredMessage)
  }

  const headers = new Headers(options.headers)
  const accessToken = getAccessToken()
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`)
  }
  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  let response
  try {
    response = await fetch(new URL(path, API_BASE_URL), {
      ...options,
      headers,
      credentials: 'omit',
    })
  } catch {
    throw new Error(
      `Could not reach the ScamRoute API at ${API_BASE_URL}. Check the backend URL and server availability.`,
    )
  }

  const contentType = response.headers.get('content-type') ?? ''
  const payload = contentType.includes('application/json')
    ? await response.json()
    : null

  if (!response.ok) {
    throw new Error(
      payload?.error?.message ??
        payload?.message ??
        `The request failed (${response.status}).`,
    )
  }

  return payload
}

export function apiUpload(path, body, { onUploadProgress, onResponseProgress } = {}) {
  if (!API_BASE_URL) {
    return Promise.reject(new Error(apiNotConfiguredMessage))
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    let responseOffset = 0
    let pendingLine = ''
    let result
    let settled = false

    const handleEvent = (event) => {
      if (event.type === 'progress') {
        if (
          !['preparing', 'recognizing', 'complete'].includes(event.stage) ||
          !Number.isFinite(event.progress) ||
          event.progress < 0 ||
          event.progress > 100
        ) {
          throw new Error('The OCR service returned an invalid response.')
        }
        onResponseProgress?.({
          stage: event.stage,
          progress: event.progress,
        })
      } else if (event.type === 'result') {
        if (
          result ||
          typeof event.data?.extractedText !== 'string' ||
          !Number.isFinite(event.data.confidence) ||
          !Array.isArray(event.data.warnings)
        ) {
          throw new Error('The OCR service returned an invalid response.')
        }
        result = event.data
      } else if (event.type === 'error') {
        throw new Error(event.error?.message ?? 'Text extraction failed.')
      } else {
        throw new Error('The OCR service returned an invalid response.')
      }
    }

    const fail = (error) => {
      if (!settled) {
        settled = true
        reject(error)
        xhr.abort()
      }
    }

    const readEvents = () => {
      const responseText = xhr.responseText
      pendingLine += responseText.slice(responseOffset)
      responseOffset = responseText.length
      const lines = pendingLine.split('\n')
      pendingLine = lines.pop() ?? ''

      for (const line of lines) {
        if (!line.trim()) continue
        let event
        try {
          event = JSON.parse(line)
        } catch {
          throw new Error('The OCR service returned an invalid response.')
        }
        handleEvent(event)
      }
    }

    xhr.open('POST', new URL(path, API_BASE_URL))
    xhr.timeout = 190000
    const accessToken = getAccessToken()
    if (accessToken) {
      xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`)
    }

    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) {
        onUploadProgress?.({
          percent: Math.round((event.loaded / event.total) * 100),
        })
      }
    })
    xhr.upload.addEventListener('load', () => {
      onUploadProgress?.({ percent: 100 })
    })
    xhr.addEventListener('progress', () => {
      try {
        readEvents()
      } catch (error) {
        fail(error)
      }
    })
    xhr.addEventListener('error', () => {
      fail(new Error(
        `Could not reach the ScamRoute API at ${API_BASE_URL}. Check the backend URL and server availability.`,
      ))
    })
    xhr.addEventListener('timeout', () => {
      fail(new Error('Text extraction timed out. Try a smaller or clearer screenshot.'))
    })
    xhr.addEventListener('abort', () => {
      if (!settled) {
        settled = true
        reject(new Error('The OCR upload was interrupted. Please try again.'))
      }
    })
    xhr.addEventListener('load', () => {
      try {
        if (xhr.status < 200 || xhr.status >= 300) {
          let payload
          try {
            payload = JSON.parse(xhr.responseText)
          } catch {
            payload = null
          }
          throw new Error(
            payload?.error?.message ??
              `The request failed (${xhr.status}).`,
          )
        }
        readEvents()
        if (pendingLine.trim()) {
          handleEvent(JSON.parse(pendingLine))
        }
        if (!result) {
          throw new Error('The OCR service returned no extracted text.')
        }
        settled = true
        resolve(result)
      } catch (error) {
        fail(error)
      }
    })

    xhr.send(body)
  })
}
