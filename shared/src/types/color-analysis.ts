export type Undertone = 'warm' | 'cool' | 'neutral';
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type TaskStatus = 'pending' | 'processing' | 'succeeded' | 'failed';

export interface PaletteColor {
  name: string;
  hex: string;
}

export interface ColorAnalysis {
  id: string;
  status: TaskStatus;
  detectedSkinToneHex: string | null;
  detectedEyeColorHex: string | null;
  detectedHairColorHex: string | null;
  detectedLipColorHex: string | null;
  undertone: Undertone | null;
  undertoneConfidence: number | null;
  season: Season | null;
  contrastScore: number | null;
  subSeason: string | null;
  recommendedPalette: PaletteColor[] | null;
  complementaryPalette: PaletteColor[] | null;
  avoidPalette: PaletteColor[] | null;
  algorithmVersion: string | null;
  errorMessage: string | null;
  createdAt: string;
}
