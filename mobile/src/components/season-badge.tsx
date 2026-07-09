import { StyleSheet, View } from 'react-native';
import type { Season } from '@personal-stylist/shared';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

const SEASON_LABEL: Record<Season, string> = {
  spring: 'Spring',
  summer: 'Summer',
  autumn: 'Autumn',
  winter: 'Winter',
};

const SEASON_COLOR: Record<Season, string> = {
  spring: '#F2A65A',
  summer: '#8AA9C9',
  autumn: '#A6612E',
  winter: '#3E5C99',
};

interface SeasonBadgeProps {
  season: Season;
  subSeason?: string | null;
}

export function SeasonBadge({ season, subSeason }: SeasonBadgeProps) {
  return (
    <View style={[styles.badge, { backgroundColor: SEASON_COLOR[season] }]}>
      <ThemedText type="smallBold" style={styles.label}>
        {subSeason ?? SEASON_LABEL[season]}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: Spacing.five,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  label: {
    color: '#ffffff',
  },
});
