function cosineSimilarity(left, right) {
  if (!Array.isArray(left) || left.length !== right.length) return null
  let dot = 0
  let leftMagnitude = 0
  let rightMagnitude = 0

  for (let index = 0; index < left.length; index += 1) {
    const leftValue = left[index]
    const rightValue = right[index]
    if (!Number.isFinite(leftValue) || !Number.isFinite(rightValue)) {
      return null
    }
    dot += leftValue * rightValue
    leftMagnitude += leftValue * leftValue
    rightMagnitude += rightValue * rightValue
  }

  if (leftMagnitude === 0 || rightMagnitude === 0) return null
  return dot / Math.sqrt(leftMagnitude * rightMagnitude)
}

export function createLocalVectorStore({ KnowledgeChunk }) {
  return Object.freeze({
    async search({ queryEmbedding, model, topK, threshold }) {
      const cursor = KnowledgeChunk.find({
        embeddingModel: model,
        embeddingDimensions: queryEmbedding.length,
        embedding: { $exists: true },
      })
        .select(
          'chunkId documentId chunkIndex text pageOrSection embedding embeddingModel embeddingDimensions',
        )
        .populate({
          path: 'documentId',
          match: { status: 'processed', verificationStatus: 'verified' },
          select:
            'title publisher sourceUrl publicationDate retrievedAt lastVerifiedAt',
        })
        .lean()
        .cursor()
      const results = []
      try {
        for await (const chunk of cursor) {
          if (!chunk.documentId || !chunk.chunkId) continue
          const score = cosineSimilarity(queryEmbedding, chunk.embedding)
          if (score === null || score < threshold) continue

          results.push({
            chunkId: chunk.chunkId,
            documentId: chunk.documentId._id.toString(),
            title: chunk.documentId.title,
            publisher: chunk.documentId.publisher,
            sourceUrl: chunk.documentId.sourceUrl,
            publicationDate: chunk.documentId.publicationDate,
            retrievedAt: chunk.documentId.retrievedAt,
            lastVerifiedAt: chunk.documentId.lastVerifiedAt,
            pageOrSection: chunk.pageOrSection,
            excerpt: chunk.text,
            similarity: score,
          })
          results.sort(
            (left, right) =>
              right.similarity - left.similarity ||
              left.chunkId.localeCompare(right.chunkId),
          )
          if (results.length > topK) results.pop()
        }
      } finally {
        await cursor.close()
      }

      return results
    },
  })
}
