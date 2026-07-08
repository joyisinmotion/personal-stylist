import { z } from 'zod';

export const garmentCategorySchema = z.enum([
  'top',
  'bottom',
  'dress',
  'outerwear',
  'shoes',
  'accessory',
  'other',
]);

export const createWardrobeItemSchema = z.object({
  category: garmentCategorySchema.default('other'),
  label: z.string().trim().max(120).optional(),
  sourceUrl: z.string().trim().url().optional(),
});
export type CreateWardrobeItemInput = z.infer<typeof createWardrobeItemSchema>;

export const updateWardrobeItemSchema = z.object({
  category: garmentCategorySchema.optional(),
  label: z.string().trim().max(120).optional(),
  isArchived: z.boolean().optional(),
});
export type UpdateWardrobeItemInput = z.infer<typeof updateWardrobeItemSchema>;
