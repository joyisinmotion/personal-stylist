import { Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';
import { Spacing } from '@/constants/theme';

export default function AccountScreen() {
  const { user, logout } = useAuth();
  const theme = useTheme();

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ThemedView style={styles.container}>
        <ThemedText type="title">Account</ThemedText>

        <ThemedView style={styles.field}>
          <ThemedText themeColor="textSecondary" type="small">
            Name
          </ThemedText>
          <ThemedText>{user?.name ?? '—'}</ThemedText>
        </ThemedView>

        <ThemedView style={styles.field}>
          <ThemedText themeColor="textSecondary" type="small">
            Email
          </ThemedText>
          <ThemedText>{user?.email}</ThemedText>
        </ThemedView>

        <Pressable style={[styles.button, { backgroundColor: theme.backgroundElement }]} onPress={logout}>
          <ThemedText type="smallBold">Log out</ThemedText>
        </Pressable>
      </ThemedView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.five,
    gap: Spacing.four,
  },
  field: {
    gap: Spacing.half,
  },
  button: {
    borderRadius: Spacing.two,
    paddingVertical: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
