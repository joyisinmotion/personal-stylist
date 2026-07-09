import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as Crypto from 'expo-crypto';
import { router } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useTheme } from '@/hooks/use-theme';
import { Spacing } from '@/constants/theme';
import { colorAnalysisApi, ApiError } from '@/lib/api';

export default function CaptureScreen() {
  const theme = useTheme();
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function pickFrom(source: 'camera' | 'library') {
    setError(null);
    const permission =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      setError('Permission is required to continue.');
      return;
    }

    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8, allowsEditing: true })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8, allowsEditing: true });

    if (!result.canceled && result.assets[0]) {
      setPhoto(result.assets[0]);
    }
  }

  async function submit() {
    if (!photo) return;
    setError(null);
    setIsSubmitting(true);
    try {
      const clientRequestId = Crypto.randomUUID();
      const mimeType = photo.mimeType ?? 'image/jpeg';
      const { id } = await colorAnalysisApi.create(clientRequestId, photo.uri, mimeType);
      router.replace(`/analysis/${id}/processing`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
      setIsSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ThemedView style={styles.container}>
        <ThemedText type="title">Take a selfie</ThemedText>
        <ThemedText themeColor="textSecondary">
          Use good natural light and a neutral background for the most accurate result.
        </ThemedText>

        {photo && <Image source={{ uri: photo.uri }} style={styles.preview} contentFit="cover" />}

        <ThemedView style={styles.row}>
          <Pressable
            style={[styles.button, styles.rowButton, { backgroundColor: theme.backgroundElement }]}
            onPress={() => pickFrom('camera')}>
            <ThemedText type="smallBold">Camera</ThemedText>
          </Pressable>
          <Pressable
            style={[styles.button, styles.rowButton, { backgroundColor: theme.backgroundElement }]}
            onPress={() => pickFrom('library')}>
            <ThemedText type="smallBold">Photo library</ThemedText>
          </Pressable>
        </ThemedView>

        {error && <ThemedText>{error}</ThemedText>}

        <Pressable
          style={[styles.button, { backgroundColor: theme.text, opacity: photo && !isSubmitting ? 1 : 0.5 }]}
          disabled={!photo || isSubmitting}
          onPress={submit}>
          {isSubmitting ? (
            <ActivityIndicator color={theme.background} />
          ) : (
            <ThemedText themeColor="background" type="smallBold">
              Analyze my colors
            </ThemedText>
          )}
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
    gap: Spacing.three,
  },
  preview: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  button: {
    borderRadius: Spacing.two,
    paddingVertical: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowButton: {
    flex: 1,
  },
});
