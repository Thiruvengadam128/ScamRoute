import { z } from 'zod'

const isHttpUrl = (value) => {
  try {
    const parsedUrl = new URL(value)
    return (
      ['http:', 'https:'].includes(parsedUrl.protocol) &&
      parsedUrl.hostname.length > 0
    )
  } catch {
    return false
  }
}

export const textAnalysisSchema = z
  .object({
    text: z.string().trim().min(1).max(6000),
    language: z.enum(['en', 'ta']).optional().default('en'),
    inputType: z.enum(['text', 'email']).optional().default('text'),
    saveConsent: z.boolean().optional().default(false),
    aiConsent: z.boolean().optional().default(false),
  })
  .strict()

export const urlAnalysisSchema = z
  .object({
    url: z
      .string()
      .trim()
      .min(1)
      .max(2048)
      .refine(isHttpUrl, 'Enter a valid HTTP or HTTPS URL.'),
    language: z.enum(['en', 'ta']).optional().default('en'),
    saveConsent: z.boolean().optional().default(false),
    aiConsent: z.boolean().optional().default(false),
    reputationConsent: z.boolean().optional().default(false),
  })
  .strict()

export const ocrImageSchema = z
  .object({
    language: z.enum(['en', 'ta']).optional().default('en'),
  })
  .strict()
