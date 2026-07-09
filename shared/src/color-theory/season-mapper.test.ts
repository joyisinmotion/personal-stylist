import { describe, expect, it } from 'vitest';
import { deriveSeasonPalette } from './season-mapper';
import referenceSet from './__fixtures__/reference-set.json';

interface FixtureEntry {
  label: string;
  expectedSeason: 'spring' | 'summer' | 'autumn' | 'winter';
  skinToneHex: string;
  eyeColorHex: string;
  hairColorHex: string;
  lipColorHex: string;
  eyebrowColorHex?: string;
  sourceNote: string;
}

const entries = referenceSet.entries as FixtureEntry[];

// Undertone axis (warm vs. cool) must never flip - that's a hard bug per
// PLAN.md, not a fuzzy boundary case. Depth-axis (light vs. deep)
// disagreements are expected on the 3 fixtures labeled "boundary-*".
const WARM_SEASONS = new Set(['spring', 'autumn']);

describe('deriveSeasonPalette', () => {
  it.each(entries)('$label -> undertone axis matches expected season family', (fixture) => {
    const result = deriveSeasonPalette(fixture);
    const expectedWarm = WARM_SEASONS.has(fixture.expectedSeason);
    const actualWarm = WARM_SEASONS.has(result.season);
    expect(actualWarm).toBe(expectedWarm);
  });

  it('matches the expected season for ~80-90% of the reference set', () => {
    const results = entries.map((fixture) => ({
      fixture,
      result: deriveSeasonPalette(fixture),
    }));
    const matches = results.filter(({ fixture, result }) => result.season === fixture.expectedSeason);
    const matchRate = matches.length / entries.length;

    expect(matchRate).toBeGreaterThanOrEqual(0.8);
    expect(matchRate).toBeLessThanOrEqual(0.95);
  });

  it('every result includes the full palette and intermediate scores', () => {
    for (const fixture of entries) {
      const result = deriveSeasonPalette(fixture);
      expect(result.recommended.length).toBeGreaterThan(0);
      expect(result.complementary.length).toBeGreaterThan(0);
      expect(result.avoid.length).toBeGreaterThan(0);
      expect(result.undertoneConfidence).toBeGreaterThanOrEqual(0);
      expect(result.undertoneConfidence).toBeLessThanOrEqual(1);
      expect(result.contrastScore).toBeGreaterThanOrEqual(0);
      expect(result.contrastScore).toBeLessThanOrEqual(1);
      expect(result.algorithmVersion).toBeTruthy();
    }
  });

  it('is deterministic for the same input', () => {
    const input = entries[0]!;
    expect(deriveSeasonPalette(input)).toEqual(deriveSeasonPalette(input));
  });
});
