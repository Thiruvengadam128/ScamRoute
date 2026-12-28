import { AiProviderError } from '../ai.errors.js'

const MAX_RESPONSE_BYTES = 32 * 1024
const AI_RESPONSE_FORMAT = Object.freeze({
  type: 'object',
  properties: {
    explanation: { type: 'string', maxLength: 1200 },
    techniques: {
      type: 'array',
      maxItems: 6,
      items: {
        type: 'object',
        properties: {
          type: {
            type: 'string',
            enum: [
              'urgency_pressure',
              'authority_impersonation',
              'credential_harvesting',
              'payment_pressure',
              'prize_bait',
              'job_offer',
              'remote_access',
              'link_pressure',
              'other',
            ],
          },
          explanation: { type: 'string', maxLength: 400 },
        },
        required: ['type', 'explanation'],
        additionalProperties: false,
      },
    },
    confidence: { type: 'string', enum: ['low', 'medium', 'high'] },
    uncertainty: { type: 'string', maxLength: 500 },
    safeNextSteps: {
      type: 'array',
      maxItems: 5,
      items: { type: 'string', maxLength: 300 },
    },
  },
  required: [
    'explanation',
    'techniques',
    'confidence',
    'uncertainty',
    'safeNextSteps',
  ],
  additionalProperties: false,
})

export function createOllamaProvider({
  baseUrl,
  model,
  timeoutMs,
  fetchImpl = fetch,
}) {
  async function request(path, options = {}) {
    let response

    try {
      response = await fetchImpl(`${baseUrl}${path}`, {
        ...options,
        signal: AbortSignal.timeout(timeoutMs),
      })
    } catch (error) {
      if (error?.name === 'AbortError' || error?.name === 'TimeoutError') {
        throw new AiProviderError('AI_TIMEOUT')
      }
      throw new AiProviderError('AI_UNAVAILABLE')
    }

    if (!response.ok) {
      throw new AiProviderError(
        response.status === 404 ? 'AI_MODEL_UNAVAILABLE' : 'AI_UNAVAILABLE',
      )
    }

    let bodyText
    try {
      bodyText = await response.text()
    } catch {
      throw new AiProviderError('AI_UNAVAILABLE')
    }

    if (Buffer.byteLength(bodyText, 'utf8') > MAX_RESPONSE_BYTES) {
      throw new AiProviderError('AI_INVALID_RESPONSE')
    }

    try {
      return JSON.parse(bodyText)
    } catch {
      throw new AiProviderError('AI_INVALID_RESPONSE')
    }
  }

  return Object.freeze({
    async checkAvailability() {
      const body = await request('/api/tags')
      if (!Array.isArray(body?.models)) {
        throw new AiProviderError('AI_INVALID_RESPONSE')
      }

      const modelAvailable = body.models.some(
        (availableModel) =>
          availableModel?.name === model || availableModel?.model === model,
      )
      if (!modelAvailable) {
        throw new AiProviderError('AI_MODEL_UNAVAILABLE')
      }
      return true
    },

    async generate({ systemPrompt, userPayload }) {
      const body = await request('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          stream: false,
          format: AI_RESPONSE_FORMAT,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: JSON.stringify(userPayload) },
          ],
          options: { temperature: 0.1, num_predict: 250 },
        }),
      })

      const content = body?.message?.content
      if (typeof content !== 'string') {
        throw new AiProviderError('AI_INVALID_RESPONSE')
      }

      try {
        return JSON.parse(content)
      } catch {
        throw new AiProviderError('AI_INVALID_RESPONSE')
      }
    },
  })
}
