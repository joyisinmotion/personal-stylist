import type { TaskStatus } from './color-analysis';

export type PaletteMatch = 'recommended' | 'complementary' | 'avoid';

export interface TryOnResult {
  id: string;
  status: TaskStatus;
  colorAnalysisId: string | null;
  wardrobeItemId: string;
  resultImageUrl: string | null;
  paletteMatch: PaletteMatch | null;
  errorMessage: string | null;
  createdAt: string;
}
