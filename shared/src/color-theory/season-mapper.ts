import type { PaletteColor, Season, Undertone } from '../types/color-analysis';
import { hexToLab } from './color-space';
import { SEASON_PALETTES } from './season-palettes';

export const SEASON_MAPPER_ALGORITHM_VERSION = 'season-mapper@1';

export interface DeriveSeasonPaletteInput {
  skinToneHex: string;
  eyeColorHex: string;
  hairColorHex: string;
  lipColorHex: string;
  eyebrowColorHex?: string;
}

export interface DeriveSeasonPaletteResult {
  undertone: Undertone;
  undertoneConfidence: number;
  season: Season;
  contrastScore: number;
  subSeason?: string;
  recommended: PaletteColor[];
  complementary: PaletteColor[];
  avoid: PaletteColor[];
  algorithmVersion: string;
}

// Lab b-over-a ratio bands for the skin hex. Above WARM = warm, below COOL =
// cool, in between = neutral. Tuned against the synthetic reference set in
// __fixtures__/reference-set.json; re-tune once real YouCam fixtures land.
const UNDERTONE_WARM_RATIO = 1.8;
const UNDERTONE_COOL_RATIO = 1.1;

// Average Lab lightness (skin + hair) / 100 threshold for light vs. deep.
const DEPTH_LIGHT_THRESHOLD = 0.62;

function clamp01(n: number): number {
  return Math.min(1, Math.max(0, n));
}

/**
 * Warm/cool/neutral undertone from the skin hex's Lab a-b hue. Skin is
 * always slightly reddish (a > 0); the b-over-a ratio tracks how far the hue
 * leans yellow-golden (warm) vs. pink-rose (cool).
 */
function deriveUndertone(skinHex: string): { undertone: Undertone; confidence: number; ratio: number } {
  const { a, b } = hexToLab(skinHex);
  const ratio = a === 0 ? (b >= 0 ? Infinity : -Infinity) : b / a;

  if (ratio > UNDERTONE_WARM_RATIO) {
    const confidence = clamp01((ratio - UNDERTONE_WARM_RATIO) / UNDERTONE_WARM_RATIO);
    return { undertone: 'warm', confidence, ratio };
  }
  if (ratio < UNDERTONE_COOL_RATIO) {
    const confidence = clamp01((UNDERTONE_COOL_RATIO - ratio) / UNDERTONE_COOL_RATIO);
    return { undertone: 'cool', confidence, ratio };
  }
  const mid = (UNDERTONE_WARM_RATIO + UNDERTONE_COOL_RATIO) / 2;
  const halfBand = (UNDERTONE_WARM_RATIO - UNDERTONE_COOL_RATIO) / 2;
  const confidence = 1 - clamp01(Math.abs(ratio - mid) / halfBand);
  return { undertone: 'neutral', confidence, ratio };
}

/**
 * Depth (light vs. deep) from average skin+hair Lab lightness, and contrast
 * from the lightness gap between skin and hair — the two Lab-L-derived
 * signals the plan's depth/contrast axis reduces to.
 */
function deriveDepthAndContrast(
  skinHex: string,
  hairHex: string,
): { isLight: boolean; depthScore: number; contrastScore: number } {
  const skinLab = hexToLab(skinHex);
  const hairLab = hexToLab(hairHex);
  const avgL = (skinLab.l + hairLab.l) / 2;
  const depthScore = clamp01(avgL / 100);
  const contrastScore = clamp01(Math.abs(skinLab.l - hairLab.l) / 100);
  return { isLight: depthScore >= DEPTH_LIGHT_THRESHOLD, depthScore, contrastScore };
}

function pickSeason(undertone: Undertone, isLight: boolean, ratio: number): Season {
  // Neutral undertone: break the tie using which side of the neutral band
  // the ratio actually sits on, so the result is still deterministic.
  const leansWarm = undertone === 'warm' || (undertone === 'neutral' && ratio >= (UNDERTONE_WARM_RATIO + UNDERTONE_COOL_RATIO) / 2);
  if (leansWarm) {
    return isLight ? 'spring' : 'autumn';
  }
  return isLight ? 'summer' : 'winter';
}

/**
 * Deterministic season-mapping algorithm: raw YouCam-detected colors in,
 * season classification + recommended/complementary/avoid palettes out.
 * Dependency-free so it's independently testable and re-runnable against
 * frozen fixtures without re-calling YouCam.
 */
export function deriveSeasonPalette(input: DeriveSeasonPaletteInput): DeriveSeasonPaletteResult {
  const { undertone, confidence, ratio } = deriveUndertone(input.skinToneHex);
  const { isLight, contrastScore } = deriveDepthAndContrast(input.skinToneHex, input.hairColorHex);
  const season = pickSeason(undertone, isLight, ratio);
  const palette = SEASON_PALETTES[season];

  return {
    undertone,
    undertoneConfidence: confidence,
    season,
    contrastScore,
    recommended: palette.recommended,
    complementary: palette.complementary,
    avoid: palette.avoid,
    algorithmVersion: SEASON_MAPPER_ALGORITHM_VERSION,
  };
}
