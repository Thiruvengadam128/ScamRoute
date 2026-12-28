import { config } from '../../config/env.js'
import { KnowledgeChunk, KnowledgeDocument } from '../../models/index.js'
import { createEmbeddingService } from './embedding.service.js'
import { createKnowledgeIngestionService } from './knowledge-ingestion.service.js'
import { createLocalVectorStore } from './local-vector-store.js'
import { createOllamaEmbeddingProvider } from './providers/ollama-embedding.provider.js'
import { createRagService } from './rag.service.js'

const embeddingProvider = createOllamaEmbeddingProvider({
  baseUrl: config.ai.ollamaBaseUrl,
  model: config.rag.embeddingModel,
  timeoutMs: config.rag.embeddingTimeoutMs,
})

export const embeddingService = createEmbeddingService({
  provider: embeddingProvider,
  batchSize: config.rag.embeddingBatchSize,
  model: config.rag.embeddingModel,
})

const vectorStore = createLocalVectorStore({ KnowledgeChunk })

export const ragService = createRagService({
  enabled: config.rag.enabled,
  embeddingService,
  vectorStore,
  topK: config.rag.topK,
  similarityThreshold: config.rag.similarityThreshold,
})

export const knowledgeIngestionService = createKnowledgeIngestionService({
  KnowledgeDocument,
  KnowledgeChunk,
  embeddingService,
  chunkSize: config.rag.chunkSize,
  chunkOverlap: config.rag.chunkOverlap,
})

export { embeddingProvider }
export { ragFailureStatus } from './rag.service.js'
