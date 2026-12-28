import { z } from 'zod'

export const idParamsSchema = z
  .object({
    id: z.string().regex(/^[a-f\d]{24}$/i, 'ID must be a valid MongoDB ID.'),
  })
  .strict()
