import React, { useState } from 'react';
import { Redirect, useRouter } from 'expo-router';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Button, Input, Surface, Wordmark } from '@/components';
import { NoodleBadge } from '@/illustrations';
import { useAuthStore } from '@/store/authStore';
import { useOnboardingStore } from '@/store/onboardingStore';
import { colors, spacing, useResponsiveLayout } from '@/theme';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function EmailScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const submitEmail = useAuthStore((s) => s.submitEmail);
  const loading = useAuthStore((s) => s.loading);
  const storeError = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);
  const guestResultJson = useOnboardingStore((s) => s.guestResultJson);
  const guestResultSynced = useOnboardingStore((s) => s.guestResultSynced);
  const hasPendingGuestResult = Boolean(guestResultJson && !guestResultSynced);

  const { screenPaddingX, formColumnStyle } = useResponsiveLayout();
  const [email, setEmail] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  if (user) {
    return (
      <Redirect
        href={
          user.has_completed_diagnostic
            ? '/(main)/home'
            : '/(onboarding)/diagnostic'
        }
      />
    );
  }

  const handleContinue = async () => {
    const trimmed = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(trimmed)) {
      setLocalError('Please enter a valid email address.');
      return;
    }

    setLocalError(null);
    clearError();

    try {
      const { requiresCode } = await submitEmail(trimmed);
      if (requiresCode) {
        router.push('/(auth)/verify');
      } else {
        const authedUser = useAuthStore.getState().user;
        router.replace(
          authedUser?.has_completed_diagnostic
            ? '/(main)/home'
            : '/(onboarding)/diagnostic'
        );
      }
    } catch {
      // error is captured in authStore
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={[
            styles.container,
            { paddingHorizontal: screenPaddingX },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.column, formColumnStyle]}>
            <View style={styles.topBar}>
            <Pressable
              onPress={() => router.back()}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <AppText variant="caption" tone="secondary">
                ← Back
              </AppText>
            </Pressable>
            <Wordmark size="standard" />
          </View>

          <View style={styles.content}>
            <AppText variant="pageHeading">Enter your email</AppText>
            <AppText variant="supporting" tone="secondary">
              No passwords. We’ll send a one-time 6-digit code the first time
              you join. After that, you’re straight in.
            </AppText>

            <Surface tone="surface" style={styles.noodleRow}>
              <NoodleBadge size={44} />
              <AppText variant="supporting" tone="secondary" style={styles.flex}>
                {hasPendingGuestResult
                  ? 'Save Stage 1 and unlock your personalized path.'
                  : 'Your progress, Clarity Points, and lifetime unlock stay synced to this email.'}
              </AppText>
            </Surface>

            <View style={styles.form}>
              <Input
                label="Email address"
                placeholder="you@domain.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                returnKeyType="done"
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  if (localError) setLocalError(null);
                  if (storeError) clearError();
                }}
                onSubmitEditing={handleContinue}
                error={localError ?? storeError ?? undefined}
              />
            </View>
          </View>

          <View style={styles.footer}>
            <Button
              label="Continue"
              onPress={handleContinue}
              loading={loading}
              disabled={!email.trim()}
            />
          </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  flex: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
  },
  column: {
    flexGrow: 1,
    justifyContent: 'flex-start',
    gap: spacing.lg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  content: {
    gap: spacing.sm,
  },
  noodleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
  },
  form: {
    marginTop: spacing.xs,
  },
  footer: {
    paddingTop: spacing.xs,
  },
});
