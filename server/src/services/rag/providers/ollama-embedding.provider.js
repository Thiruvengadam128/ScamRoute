import { RagProviderError } from '../rag.errors.js'

const MAX_RESPONSE_BYTES = 4 * 1024 * 1024
const MAX_EMBEDDING_DIMENSIONS = 4096

function modelMatches(installedModel, configuredModel) {
  return (
    installedModel === configuredModel ||
    installedModel === `${configuredModel}:latest` ||
    configuredModel === `${installedModel}:latest`
  )
}

export function createOllamaEmbeddingProvider({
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
        throw new RagProviderError('RAG_TIMEOUT')
      }
      throw new RagProviderError('RAG_UNAVAILABLE')
    }

    if (!response.ok) {
      throw new RagProviderError(
        response.status === 404 ? 'RAG_MODEL_UNAVAILABLE' : 'RAG_UNAVAILABLE',
      )
    }

    let bodyText
    try {
      bodyText = await response.text()
    } catch {
      throw new RagProviderError('RAG_UNAVAILABLE')
    }

    if (Buffer.byteLength(bodyText, 'utf8') > MAX_RESPONSE_BYTES) {
      throw new RagProviderError('RAG_INVALID_RESPONSE')
    }

    try {
      return JSON.parse(bodyText)
    } catch {
      throw new RagProviderError('RAG_INVALID_RESPONSE')
    }
  }

  return Object.freeze({
    model,

    async checkAvailability() {
      const body = await request('/api/tags')
      if (!Array.isArray(body?.models)) {
        throw new RagProviderError('RAG_INVALID_RESPONSE')
      }

      if (
        !body.models.some((availableModel) =>
          modelMatches(
            availableModel?.name ?? availableModel?.model,
            model,
          ),
        )
      ) {
        throw new RagProviderError('RAG_MODEL_UNAVAILABLE')
      }
      return true
    },

    async embed(texts) {
      if (
        !Array.isArray(texts) ||
        texts.length === 0 ||
        texts.some((text) => typeof text !== 'string' || !text.trim())
      ) {
        throw new RagProviderError('RAG_INVALID_RESPONSE')
      }

      const body = await request('/api/embed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, input: texts }),
      })
      const embeddings = body?.embeddings
      if (
        !Array.isArray(embeddings) ||
        embeddings.length !== texts.length ||
        embeddings.some(
          (vector) =>
            !Array.isArray(vector) ||
            vector.length === 0 ||
            vector.length > MAX_EMBEDDING_DIMENSIONS ||
            vector.some((value) => !Number.isFinite(value)),
        )
      ) {
        throw new RagProviderError('RAG_INVALID_RESPONSE')
      }

      const dimensions = embeddings[0].length
      if (
        embeddings.some((vector) => vector.length !== dimensions) ||
        embeddings.some((vector) => vector.every((value) => value === 0))
      ) {
        throw new RagProviderError('RAG_INVALID_RESPONSE')
      }

      return embeddings
    },
  })
}
