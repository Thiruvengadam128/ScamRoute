import { redactForAi } from '../analysis/redaction.service.js'

const unavailableStatuses = {
  RAG_TIMEOUT: 'timeout',
  RAG_UNAVAILABLE: 'unavailable',
  RAG_MODEL_UNAVAILABLE: 'model_unavailable',
  RAG_INVALID_RESPONSE: 'invalid_response',
}

export function createRagService({
  enabled,
  embeddingService,
  vectorStore,
  topK,
  similarityThreshold,
}) {
  return Object.freeze({
    async retrieve({ consent, text }) {
      if (!enabled) {
        return { status: 'disabled', sources: [], evidence: [] }
      }
      if (!consent) {
        return { status: 'not_requested', sources: [], evidence: [] }
      }

      const query = redactForAi(text)
      if (!query.trim()) {
        return { status: 'insufficient_evidence', sources: [], evidence: [] }
      }

      const queryEmbedding = await embeddingService.embedQuery(query)
      const results = await vectorStore.search({
        queryEmbedding,
        model: embeddingService.model,
        topK,
        threshold: similarityThreshold,
      })
      const sources = results.map((result) => ({
        documentId: result.documentId,
        chunkId: result.chunkId,
        title: redactForAi(result.title).slice(0, 300),
        publisher: redactForAi(result.publisher).slice(0, 200),
        sourceUrl: result.sourceUrl,
        publicationDate: result.publicationDate,
        retrievedAt: result.retrievedAt,
        lastVerifiedAt: result.lastVerifiedAt,
        pageOrSection: result.pageOrSection,
        excerpt: redactForAi(result.excerpt).slice(0, 700),
        relevance: Number(result.similarity.toFixed(4)),
      }))
      return {
        status: sources.length ? 'available' : 'insufficient_evidence',
        sources,
        evidence: sources.map(
          ({
            documentId,
            chunkId,
            title,
            publisher,
            pageOrSection,
            excerpt,
          }) => ({
            documentId,
            chunkId,
            title,
            publisher,
            pageOrSection,
            excerpt,
          }),
        ),
      }
    },
  })
}

export function ragFailureStatus(error) {
  return unavailableStatuses[error?.code] ?? 'unavailable'
}
