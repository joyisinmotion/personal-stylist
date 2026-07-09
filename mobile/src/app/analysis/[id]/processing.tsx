import { useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';

import { ProcessingSpinner } from '@/components/processing-spinner';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { colorAnalysisApi, ApiError } from '@/lib/api';

const POLL_INTERVAL_MS = 2500;
const MAX_POLL_INTERVAL_MS = 8000;

export default function ProcessingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [error, setError] = useState<string | null>(null);
  const cancelledRef = useRef(false);

  useEffect(() => {
    cancelledRef.current = false;
    let interval = POLL_INTERVAL_MS;

    async function poll() {
      if (cancelledRef.current) return;
      try {
        const analysis = await colorAnalysisApi.getStatus(id);
        if (analysis.status === 'succeeded') {
          router.replace(`/analysis/${id}/result`);
          return;
        }
        if (analysis.status === 'failed') {
          setError(analysis.errorMessage ?? 'Analysis failed. Please try again.');
          return;
        }
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
        return;
      }

      if (!cancelledRef.current) {
        interval = Math.min(interval * 1.3, MAX_POLL_INTERVAL_MS);
        setTimeout(poll, interval);
      }
    }

    poll();

    return () => {
      cancelledRef.current = true;
    };
  }, [id]);

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ThemedView style={styles.container}>
        {error ? (
          <ThemedView style={styles.errorBlock}>
            <ThemedText type="subtitle">Something went wrong</ThemedText>
            <ThemedText themeColor="textSecondary">{error}</ThemedText>
          </ThemedView>
        ) : (
          <ProcessingSpinner />
        )}
      </ThemedView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
  },
  errorBlock: {
    alignItems: 'center',
    gap: Spacing.two,
  },
});
