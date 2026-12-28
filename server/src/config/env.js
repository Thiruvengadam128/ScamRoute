import 'dotenv/config'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'

const defaultTessdataDir = fileURLToPath(
  new URL('../../tessdata/', import.meta.url),
)

const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  CLIENT_URL: z
    .string()
    .url()
    .default('http://localhost:5173')
    .transform((value) => new URL(value).origin),
  MONGODB_URI: z
    .string()
    .min(1)
    .refine(
      (value) => /^mongodb(?:\+srv)?:\/\//i.test(value),
      'MONGODB_URI must use mongodb:// or mongodb+srv://.',
    )
    .default('mongodb://127.0.0.1:27017/scamroute'),
  JWT_SECRET: z
    .string()
    .min(32, 'JWT_SECRET must contain at least 32 characters.'),
  AI_ENABLED: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
  OLLAMA_BASE_URL: z
    .string()
    .url()
    .default('http://127.0.0.1:11434')
    .refine((value) => {
      const url = new URL(value)
      return (
        url.protocol === 'http:' &&
        url.pathname === '/' &&
        ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) &&
        !url.username &&
        !url.password &&
        !url.search &&
        !url.hash
      )
    }, 'OLLAMA_BASE_URL must be a local HTTP loopback address.'),
  OLLAMA_MODEL: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[a-zA-Z0-9._:-]+$/)
    .default('qwen2.5:3b'),
  AI_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120000).default(120000),
  RAG_ENABLED: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
  OLLAMA_EMBEDDING_MODEL: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[a-zA-Z0-9._:-]+$/)
    .default('nomic-embed-text:latest'),
  RAG_EMBEDDING_TIMEOUT_MS: z.coerce
    .number()
    .int()
    .min(1000)
    .max(300000)
    .default(120000),
  RAG_CHUNK_SIZE: z.coerce.number().int().min(100).max(1200).default(650),
  RAG_CHUNK_OVERLAP: z.coerce.number().int().min(0).max(300).default(80),
  RAG_TOP_K: z.coerce.number().int().min(1).max(10).default(4),
  RAG_SIMILARITY_THRESHOLD: z.coerce.number().min(0).max(1).default(0.45),
  RAG_EMBEDDING_BATCH_SIZE: z.coerce
    .number()
    .int()
    .min(1)
    .max(32)
    .default(8),
  URL_REPUTATION_ENABLED: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
  GOOGLE_SAFE_BROWSING_API_KEY: z.string().trim().max(500).default(''),
  VIRUSTOTAL_API_KEY: z.string().trim().max(500).default(''),
  URL_REPUTATION_TIMEOUT_MS: z.coerce
    .number()
    .int()
    .min(1000)
    .max(15000)
    .default(5000),
  OCR_TIMEOUT_MS: z.coerce.number().int().min(1000).max(180000).default(90000),
  TESSDATA_DIR: z.string().trim().min(1).default(defaultTessdataDir),
}).superRefine((value, context) => {
  if (value.RAG_CHUNK_OVERLAP >= value.RAG_CHUNK_SIZE) {
    context.addIssue({
      code: 'custom',
      path: ['RAG_CHUNK_OVERLAP'],
      message: 'RAG_CHUNK_OVERLAP must be smaller than RAG_CHUNK_SIZE.',
    })
  }
})

const result = environmentSchema.safeParse(process.env)

if (!result.success) {
  const issues = result.error.issues
    .map(({ path, message }) => `${path.join('.')}: ${message}`)
    .join('; ')

  throw new Error(`Invalid server environment configuration: ${issues}`)
}

export const config = Object.freeze({
  environment: result.data.NODE_ENV,
  port: result.data.PORT,
  clientUrl: result.data.CLIENT_URL,
  mongodbUri: result.data.MONGODB_URI,
  jwtSecret: result.data.JWT_SECRET,
  ai: Object.freeze({
    enabled: result.data.AI_ENABLED,
    ollamaBaseUrl: result.data.OLLAMA_BASE_URL.replace(/\/+$/u, ''),
    model: result.data.OLLAMA_MODEL,
    timeoutMs: result.data.AI_TIMEOUT_MS,
  }),
  rag: Object.freeze({
    enabled: result.data.RAG_ENABLED,
    embeddingModel: result.data.OLLAMA_EMBEDDING_MODEL,
    embeddingTimeoutMs: result.data.RAG_EMBEDDING_TIMEOUT_MS,
    chunkSize: result.data.RAG_CHUNK_SIZE,
    chunkOverlap: result.data.RAG_CHUNK_OVERLAP,
    topK: result.data.RAG_TOP_K,
    similarityThreshold: result.data.RAG_SIMILARITY_THRESHOLD,
    embeddingBatchSize: result.data.RAG_EMBEDDING_BATCH_SIZE,
  }),
  urlReputation: Object.freeze({
    enabled: result.data.URL_REPUTATION_ENABLED,
    googleSafeBrowsingApiKey: result.data.GOOGLE_SAFE_BROWSING_API_KEY,
    virusTotalApiKey: result.data.VIRUSTOTAL_API_KEY,
    timeoutMs: result.data.URL_REPUTATION_TIMEOUT_MS,
  }),
  ocr: Object.freeze({
    timeoutMs: result.data.OCR_TIMEOUT_MS,
    tessdataDir: resolve(result.data.TESSDATA_DIR),
  }),
})
