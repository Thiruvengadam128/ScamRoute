import { RagProviderError } from './rag.errors.js'

export const OLLAMA_EMBEDDING_API_VERSION = 'ollama-api-embed-v1'

export function createEmbeddingService({ provider, batchSize, model }) {
  async function embedTexts(texts) {
    if (!Array.isArray(texts) || texts.length === 0) {
      throw new RagProviderError('RAG_INVALID_RESPONSE')
    }

    const results = []
    let dimensions
    for (let offset = 0; offset < texts.length; offset += batchSize) {
      const batch = texts.slice(offset, offset + batchSize)
      const vectors = await provider.embed(batch)
      if (
        vectors.length !== batch.length ||
        vectors.some(
          (vector) =>
            dimensions !== undefined && vector.length !== dimensions,
        )
      ) {
        throw new RagProviderError('RAG_INVALID_RESPONSE')
      }
      dimensions ??= vectors[0]?.length
      if (
        !dimensions ||
        vectors.some((vector) => vector.length !== dimensions)
      ) {
        throw new RagProviderError('RAG_INVALID_RESPONSE')
      }
      results.push(...vectors)
    }
    return results
  }

  return Object.freeze({
    model,
    version: OLLAMA_EMBEDDING_API_VERSION,
    embedTexts,
    async embedQuery(text) {
      return (await embedTexts([text]))[0]
    },
  })
}
