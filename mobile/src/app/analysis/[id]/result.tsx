import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import type { ColorAnalysis } from '@personal-stylist/shared';

import { PaletteSwatchGrid } from '@/components/palette-swatch-grid';
import { ProcessingSpinner } from '@/components/processing-spinner';
import { SeasonBadge } from '@/components/season-badge';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { colorAnalysisApi, ApiError } from '@/lib/api';

export default function ResultScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [analysis, setAnalysis] = useState<ColorAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    colorAnalysisApi
      .get(id)
      .then(setAnalysis)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Could not load your result.'));
  }, [id]);

  if (error) {
    return (
      <SafeAreaView style={{ flex: 1 }}>
        <ThemedView style={styles.center}>
          <ThemedText>{error}</ThemedText>
        </ThemedView>
      </SafeAreaView>
    );
  }

  if (!analysis || !analysis.season) {
    return (
      <SafeAreaView style={{ flex: 1 }}>
        <ThemedView style={styles.center}>
          <ProcessingSpinner label="Loading your result…" />
        </ThemedView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.container}>
        <ThemedText type="title">Your palette</ThemedText>
        <SeasonBadge season={analysis.season} subSeason={analysis.subSeason} />

        {analysis.undertone && (
          <ThemedText themeColor="textSecondary">
            {analysis.undertone === 'neutral' ? 'Neutral' : analysis.undertone === 'warm' ? 'Warm' : 'Cool'} undertone
          </ThemedText>
        )}

        {analysis.recommendedPalette && (
          <PaletteSwatchGrid title="Recommended" colors={analysis.recommendedPalette} />
        )}
        {analysis.complementaryPalette && (
          <PaletteSwatchGrid title="Complementary" colors={analysis.complementaryPalette} />
        )}
        {analysis.avoidPalette && <PaletteSwatchGrid title="Avoid" colors={analysis.avoidPalette} />}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.five,
    paddingBottom: Spacing.six,
    gap: Spacing.four,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
