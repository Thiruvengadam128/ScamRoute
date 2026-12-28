import { z } from 'zod'
import { isApprovedOfficialSourceUrl } from '../services/rag/source-policy.js'

export const knowledgeIngestionSchema = z
  .object({
    title: z.string().trim().min(3).max(300),
    sourceUrl: z
      .string()
      .trim()
      .url()
      .max(2048)
      .refine(
        isApprovedOfficialSourceUrl,
        'Use an HTTPS source URL on an approved official domain.',
      ),
    language: z.enum(['en', 'ta']),
    publicationDate: z
      .string()
      .datetime()
      .optional()
      .transform((value) => (value ? new Date(value) : undefined)),
  })
  .strict()

export const knowledgeVerificationSchema = z
  .object({
    verificationStatus: z.enum(['verified', 'unverified', 'rejected']),
  })
  .strict()
