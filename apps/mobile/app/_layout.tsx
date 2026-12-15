import React, { useEffect } from 'react';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { type ErrorBoundaryProps, Stack } from 'expo-router';
import * as ScreenOrientation from 'expo-screen-orientation';
import { StatusBar } from 'expo-status-bar';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useAuthStore } from '@/store/authStore';
import { useOnboardingStore } from '@/store/onboardingStore';
import { colors } from '@/theme';

/**
 * Shown only if a screen crashes. Uses plain components so it cannot depend on
 * whatever failed (fonts, safe area, navigation).
 */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <View style={styles.loader}>
      <Text style={styles.errorTitle}>Something went wrong.</Text>
      <Pressable
        onPress={() => void retry()}
        accessibilityRole="button"
        style={styles.errorButton}
      >
        <Text style={styles.errorButtonText}>Try again</Text>
      </Pressable>
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  const authHydrated = useAuthStore((s) => s.hydrated);
  const hydrateAuth = useAuthStore((s) => s.hydrate);

  const onboardingHydrated = useOnboardingStore((s) => s.hydrated);
  const hydrateOnboarding = useOnboardingStore((s) => s.hydrate);

  useEffect(() => {
    void Promise.all([hydrateAuth(), hydrateOnboarding()]);
  }, [hydrateAuth, hydrateOnboarding]);

  // Enforce strict portrait-only orientation on phones, tablets, and iPads
  useEffect(() => {
    if (Platform.OS === 'web') return;
    void ScreenOrientation.lockAsync(
      ScreenOrientation.OrientationLock.PORTRAIT_UP
    ).catch(() => {
      // Ignore on unsupported simulators/environments
    });
  }, []);

  if (!fontsLoaded || !authHydrated || !onboardingHydrated) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={colors.brand.cobalt} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            orientation: 'portrait_up',
            contentStyle: { backgroundColor: colors.background.primary },
          }}
        />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background.primary,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.brand.ink,
    marginBottom: 20,
  },
  errorButton: {
    backgroundColor: colors.brand.cobalt,
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  errorButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text.inverse,
  },
});
