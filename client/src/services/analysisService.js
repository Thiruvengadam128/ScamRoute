import { apiRequest, apiUpload } from './apiClient.js'

export function analyzeText(
  text,
  language,
  inputType = 'text',
  saveConsent = false,
  aiConsent = false,
) {
  return apiRequest('/api/analyze/text', {
    method: 'POST',
    body: JSON.stringify({
      text,
      language,
      inputType,
      saveConsent,
      aiConsent,
    }),
  })
}

export function getAiStatus() {
  return apiRequest('/api/ai/status')
}

export function analyzeImage(file, language, progressHandlers) {
  const body = new FormData()
  body.append('image', file)
  body.append('language', language)
  return apiUpload('/api/analyze/image', body, progressHandlers)
}

export function analyzeUrl(
  url,
  language,
  { saveConsent = false, aiConsent = false, reputationConsent = false } = {},
) {
  return apiRequest('/api/analyze/url', {
    method: 'POST',
    body: JSON.stringify({
      url,
      language,
      saveConsent,
      aiConsent,
      reputationConsent,
    }),
  })
}

export function getSavedAnalysis(id) {
  return apiRequest(`/api/analyses/${encodeURIComponent(id)}`)
}

export function listSavedAnalyses() {
  return apiRequest('/api/analyses')
}
