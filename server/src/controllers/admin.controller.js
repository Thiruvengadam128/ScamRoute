import { AuditLog, KnowledgeChunk, KnowledgeDocument } from '../models/index.js'
import {
  embeddingService,
  knowledgeIngestionService,
} from '../services/rag/index.js'
import {
  DocumentExtractionError,
  RagProviderError,
} from '../services/rag/rag.errors.js'
import { mapDocumentExtractionError } from '../services/rag/knowledge-ingestion.service.js'
import { redactForAi } from '../services/analysis/redaction.service.js'
import { getOfficialSource } from '../services/rag/source-policy.js'
import { ApiError } from '../utils/ApiError.js'

function publicDocument(document) {
  return {
    id: document._id.toString(),
    title: redactForAi(document.title),
    publisher: document.publisher,
    sourceUrl: document.sourceUrl,
    language: document.language,
    publicationDate: document.publicationDate ?? null,
    retrievedAt: document.retrievedAt ?? document.ingestedAt,
    lastVerifiedAt: document.lastVerifiedAt ?? null,
    status: document.status,
    verificationStatus: document.verificationStatus ?? 'unverified',
    fileType: document.fileType ?? null,
    checksum: document.checksum,
    curatorId: document.curatorId?.toString() ?? null,
  }
}

function providerError(error) {
  if (!(error instanceof RagProviderError)) return error
  const errors = {
    RAG_TIMEOUT: [504, 'EMBEDDING_TIMEOUT', 'Local embedding timed out. Try again later.'],
    RAG_UNAVAILABLE: [503, 'EMBEDDING_UNAVAILABLE', 'The local embedding service is unavailable.'],
    RAG_MODEL_UNAVAILABLE: [503, 'EMBEDDING_MODEL_UNAVAILABLE', 'The configured local embedding model is not installed.'],
    RAG_INVALID_RESPONSE: [502, 'EMBEDDING_INVALID_RESPONSE', 'The local embedding service returned an invalid response.'],
  }
  const [status, code, message] = errors[error.code] ?? errors.RAG_UNAVAILABLE
  return new ApiError(status, code, message)
}

async function writeAudit(req, action, document, metadataRedacted = {}) {
  await AuditLog.create({
    actorId: req.user._id,
    action,
    targetType: 'knowledge_document',
    targetId: document._id.toString(),
    requestId: req.id,
    metadataRedacted,
  })
}

export async function listKnowledgeDocuments(req, res) {
  const documents = await KnowledgeDocument.find()
    .sort({ ingestedAt: -1 })
    .limit(100)
    .lean()
  const statistics = await KnowledgeChunk.aggregate([
    { $match: { documentId: { $in: documents.map(({ _id }) => _id) } } },
    {
      $group: {
        _id: '$documentId',
        chunkCount: { $sum: 1 },
        embeddingModels: { $addToSet: '$embeddingModel' },
      },
    },
  ])
  const byDocument = new Map(
    statistics.map((item) => [
      item._id.toString(),
      {
        chunkCount: item.chunkCount,
        embeddingModels: item.embeddingModels.filter(Boolean),
      },
    ]),
  )

  res.status(200).json({
    documents: documents.map((document) => ({
      ...publicDocument(document),
      ...(byDocument.get(document._id.toString()) ?? {
        chunkCount: 0,
        embeddingModels: [],
      }),
    })),
  })
}

export async function ingestKnowledgeDocument(req, res) {
  if (!req.file) {
    throw new ApiError(
      400,
      'DOCUMENT_REQUIRED',
      'Select a PDF, TXT, or HTML document to import.',
    )
  }

  let result
  try {
    result = await knowledgeIngestionService.ingest({
      file: req.file,
      metadata: req.body,
      curatorId: req.user._id,
    })
  } catch (error) {
    if (error instanceof DocumentExtractionError) {
      throw mapDocumentExtractionError(error)
    }
    throw providerError(error)
  }

  await writeAudit(req, 'knowledge.document.imported', result.document, {
    fileType: result.document.fileType,
    sourceHost: new URL(result.document.sourceUrl).hostname,
    chunkCount: result.chunkCount,
  })
  res.status(201).json({
    document: publicDocument(result.document),
    chunkCount: result.chunkCount,
    embeddingModel: embeddingService.model,
  })
}

export async function updateKnowledgeVerification(req, res) {
  const existing = await KnowledgeDocument.findById(req.params.id)
  if (!existing) {
    throw new ApiError(404, 'KNOWLEDGE_DOCUMENT_NOT_FOUND', 'Knowledge document not found.')
  }
  if (req.body.verificationStatus === 'verified') {
    if (existing.status !== 'processed') {
      throw new ApiError(
        422,
        'KNOWLEDGE_DOCUMENT_NOT_PROCESSED',
        'Only successfully processed documents can be verified.',
      )
    }
    const source = getOfficialSource(existing.sourceUrl)
    existing.publisher = source.publisher
  }

  const update = {
    $set: { verificationStatus: req.body.verificationStatus },
  }
  if (req.body.verificationStatus === 'verified') {
    update.$set.lastVerifiedAt = new Date()
    update.$set.publisher = existing.publisher
  } else {
    update.$unset = { lastVerifiedAt: 1 }
  }

  const document = await KnowledgeDocument.findByIdAndUpdate(
    req.params.id,
    update,
    { returnDocument: 'after', runValidators: true },
  )
  if (!document) {
    throw new ApiError(404, 'KNOWLEDGE_DOCUMENT_NOT_FOUND', 'Knowledge document not found.')
  }

  await writeAudit(
    req,
    'knowledge.document.verification_updated',
    document,
    { verificationStatus: document.verificationStatus },
  )
  res.status(200).json({ document: publicDocument(document) })
}

export async function reindexKnowledgeDocument(req, res) {
  const document = await KnowledgeDocument.findById(req.params.id)
  if (!document) {
    throw new ApiError(404, 'KNOWLEDGE_DOCUMENT_NOT_FOUND', 'Knowledge document not found.')
  }

  let chunksReindexed
  try {
    chunksReindexed = await knowledgeIngestionService.reindex(document)
  } catch (error) {
    throw providerError(error)
  }
  await writeAudit(req, 'knowledge.document.reindexed', document, {
    chunkCount: chunksReindexed,
    embeddingModel: embeddingService.model,
  })
  res.status(200).json({
    document: publicDocument(document),
    chunksReindexed,
  })
}
