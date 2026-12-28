import { z } from 'zod'

export const createIncidentSchema = z
  .object({
    analysisId: z.string().regex(/^[a-f\d]{24}$/iu),
    exposureState: z.enum([
      'received_only',
      'clicked_link',
      'entered_details',
      'shared_otp_pin',
      'transferred_money',
      'installed_app',
      'unsure',
    ]),
    language: z.enum(['en', 'ta']).optional().default('en'),
  })
  .strict()

export const incidentStatusSchema = z
  .object({
    status: z.enum(['open', 'in_progress', 'resolved']),
  })
  .strict()
