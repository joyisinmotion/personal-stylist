import { z } from 'zod';

export const createTryOnSchema = z.object({
  clientRequestId: z.string().uuid(),
  wardrobeItemId: z.string().uuid(),
  colorAnalysisId: z.string().uuid().optional(),
});
export type CreateTryOnInput = z.infer<typeof createTryOnSchema>;
