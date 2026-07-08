import { z } from 'zod';

export const createColorAnalysisSchema = z.object({
  clientRequestId: z.string().uuid(),
});
export type CreateColorAnalysisInput = z.infer<typeof createColorAnalysisSchema>;
