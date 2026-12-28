import { createHash } from 'node:crypto'
import { ApiError } from '../../utils/ApiError.js'
import { redactForAi } from '../analysis/redaction.service.js'
import { chunkSections } from './chunking.service.js'
import { extractKnowledgeDocument } from './document-extraction.service.js'
import {
  DocumentExtractionError,
  RagProviderError,
} from './rag.errors.js'
import { getOfficialSource } from './source-policy.js'

export function createKnowledgeIngestionService({
  KnowledgeDocument,
  KnowledgeChunk,
  embeddingService,
  chunkSize,
  chunkOverlap,
}) {
  async function createChunks(documentId, chunks, vectors) {
    if (chunks.length !== vectors.length) {
      throw new RagProviderError('RAG_INVALID_RESPONSE')
    }
    const dimensions = vectors[0]?.length
    if (
      !dimensions ||
      vectors.some((vector) => vector.length !== dimensions)
    ) {
      throw new RagProviderError('RAG_INVALID_RESPONSE')
    }

    return KnowledgeChunk.insertMany(
      chunks.map((chunk, index) => ({
        ...chunk,
        documentId,
        embedding: vectors[index],
        embeddingModel: embeddingService.model,
        embeddingVersion: embeddingService.version,
        embeddingDimensions: dimensions,
      })),
    )
  }

  return Object.freeze({
    async ingest({ file, metadata, curatorId }) {
      const extracted = await extractKnowledgeDocument(file)
      const source = getOfficialSource(metadata.sourceUrl)
      const canonicalText = extracted.sections
        .map(({ text }) => text.trim().replace(/\s+/gu, ' '))
        .join('\n\n')
      const checksum = createHash('sha256')
        .update(canonicalText.normalize('NFC'), 'utf8')
        .digest('hex')
      const existing = await KnowledgeDocument.findOne({ checksum }).lean()
      if (existing) {
        throw new ApiError(
          409,
          'DUPLICATE_KNOWLEDGE_DOCUMENT',
          'This document content has already been imported.',
        )
      }

      const chunks = chunkSections(extracted.sections, {
        checksum,
        chunkSize,
        overlap: chunkOverlap,
      })
      if (!chunks.length) {
        throw new DocumentExtractionError('NO_EXTRACTABLE_TEXT')
      }
      const vectors = await embeddingService.embedTexts(
        chunks.map(({ text }) => redactForAi(text)),
      )
      const document = await KnowledgeDocument.create({
        title: redactForAi(metadata.title).slice(0, 300),
        publisher: source.publisher,
        sourceUrl: source.sourceUrl,
        jurisdiction: 'IN',
        language: metadata.language,
        publicationDate: metadata.publicationDate,
        retrievedAt: new Date(),
        ingestedAt: new Date(),
        status: 'processed',
        verificationStatus: 'unverified',
        fileType: extracted.fileType,
        checksum,
        curatorId,
      })

      try {
        await createChunks(document._id, chunks, vectors)
      } catch (error) {
        await KnowledgeChunk.deleteMany({ documentId: document._id })
        await KnowledgeDocument.deleteOne({ _id: document._id })
        throw error
      }

      return { document, chunkCount: chunks.length }
    },

    async reindex(document) {
      const chunks = await KnowledgeChunk.find({ documentId: document._id })
        .sort({ chunkIndex: 1 })
        .lean()
      if (!chunks.length) {
        throw new ApiError(
          422,
          'NO_KNOWLEDGE_CHUNKS',
          'This document has no extracted chunks to re-index.',
        )
      }

      const vectors = await embeddingService.embedTexts(
        chunks.map(({ text }) => redactForAi(text)),
      )
      if (
        vectors.length !== chunks.length ||
        vectors.some((vector) => vector.length !== vectors[0]?.length)
      ) {
        throw new RagProviderError('RAG_INVALID_RESPONSE')
      }
      const dimensions = vectors[0].length
      await KnowledgeChunk.bulkWrite(
        chunks.map((chunk, index) => {
          const chunkId =
            chunk.chunkId ??
            createHash('sha256')
              .update(
                `${document.checksum ?? document._id}\0${chunk.chunkIndex}\0${chunk.text}`,
                'utf8',
              )
              .digest('hex')
          return {
            updateOne: {
              filter: { _id: chunk._id, documentId: document._id },
              update: {
                $set: {
                  chunkId,
                  embedding: vectors[index],
                  embeddingModel: embeddingService.model,
                  embeddingVersion: embeddingService.version,
                  embeddingDimensions: dimensions,
                },
              },
            },
          }
        }),
      )
      return chunks.length
    },
  })
}

const extractionErrorMessages = {
  EMPTY_DOCUMENT: [400, 'EMPTY_DOCUMENT', 'Select a non-empty document.'],
  DOCUMENT_TOO_LARGE: [413, 'DOCUMENT_TOO_LARGE', 'Documents must be 10 MB or smaller.'],
  UNSUPPORTED_DOCUMENT_TYPE: [
    400,
    'UNSUPPORTED_DOCUMENT_TYPE',
    'Upload a PDF, TXT, or HTML document with a matching file type.',
  ],
  INVALID_DOCUMENT_SIGNATURE: [
    400,
    'INVALID_DOCUMENT_SIGNATURE',
    'The file content does not match the selected document type.',
  ],
  INVALID_TEXT_ENCODING: [
    400,
    'INVALID_TEXT_ENCODING',
    'The document must contain valid UTF-8 text.',
  ],
  UNREADABLE_DOCUMENT: [
    422,
    'UNREADABLE_DOCUMENT',
    'Text could not be extracted from this document.',
  ],
  PDF_PAGE_LIMIT_EXCEEDED: [
    422,
    'PDF_PAGE_LIMIT_EXCEEDED',
    'PDF documents must contain no more than 200 pages.',
  ],
  EXTRACTED_TEXT_TOO_LARGE: [
    413,
    'EXTRACTED_TEXT_TOO_LARGE',
    'Extracted document text exceeds the allowed size.',
  ],
  NO_EXTRACTABLE_TEXT: [
    422,
    'NO_EXTRACTABLE_TEXT',
    'No readable text was found. Scanned PDFs are not supported in this phase.',
  ],
}

export function mapDocumentExtractionError(error) {
  if (!(error instanceof DocumentExtractionError)) return error
  const [status, code, message] =
    extractionErrorMessages[error.code] ?? [
      422,
      'DOCUMENT_EXTRACTION_FAILED',
      'The document could not be processed.',
    ]
  return new ApiError(status, code, message)
}
