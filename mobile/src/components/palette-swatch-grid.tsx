import { StyleSheet, View } from 'react-native';
import type { PaletteColor } from '@personal-stylist/shared';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

interface PaletteSwatchGridProps {
  title: string;
  colors: PaletteColor[];
}

export function PaletteSwatchGrid({ title, colors }: PaletteSwatchGridProps) {
  if (colors.length === 0) return null;

  return (
    <View style={styles.section}>
      <ThemedText type="smallBold" themeColor="textSecondary">
        {title}
      </ThemedText>
      <View style={styles.grid}>
        {colors.map((color) => (
          <View key={color.hex} style={styles.swatchItem}>
            <View style={[styles.swatch, { backgroundColor: color.hex }]} />
            <ThemedText type="small">{color.name}</ThemedText>
          </View>
        ))}
      </View>
    </View>
  );
}

const SWATCH_SIZE = 56;

const styles = StyleSheet.create({
  section: {
    gap: Spacing.two,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
  },
  swatchItem: {
    alignItems: 'center',
    gap: Spacing.one,
    width: SWATCH_SIZE + Spacing.two,
  },
  swatch: {
    width: SWATCH_SIZE,
    height: SWATCH_SIZE,
    borderRadius: Spacing.two,
  },
});
