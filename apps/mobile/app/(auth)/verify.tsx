import React, { useEffect, useState } from 'react';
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

import { AppText, Button, Input, Wordmark } from '@/components';
import { useAuthStore } from '@/store/authStore';
import { colors, layout, spacing } from '@/theme';

const RESEND_COOLDOWN_SECONDS = 30;

export default function VerifyCodeScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const pendingEmail = useAuthStore((s) => s.pendingEmail);
  const loading = useAuthStore((s) => s.loading);
  const storeError = useAuthStore((s) => s.error);
  const verifyCode = useAuthStore((s) => s.verifyCode);
  const resendCode = useAuthStore((s) => s.resendCode);
  const clearError = useAuthStore((s) => s.clearError);

  const [code, setCode] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [resentNote, setResentNote] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(RESEND_COOLDOWN_SECONDS);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = setTimeout(() => {
      setCooldownSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [cooldownSeconds]);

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

  if (!pendingEmail) {
    return <Redirect href="/(auth)/email" />;
  }

  const handleVerify = async () => {
    const digits = code.replace(/\D/g, '');
    if (digits.length !== 6) {
      setLocalError('Enter the 6-digit verification code.');
      return;
    }

    setLocalError(null);
    clearError();

    try {
      await verifyCode(digits);
      const authedUser = useAuthStore.getState().user;
      router.replace(
        authedUser?.has_completed_diagnostic
          ? '/(main)/home'
          : '/(onboarding)/diagnostic'
      );
    } catch {
      // error is captured in authStore
    }
  };

  const handleResend = async () => {
    if (cooldownSeconds > 0 || loading) return;
    setResentNote(false);
    clearError();
    try {
      await resendCode();
      setResentNote(true);
      setCooldownSeconds(RESEND_COOLDOWN_SECONDS);
    } catch {
      // error captured in store
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.topBar}>
            <Pressable
              onPress={() => router.back()}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Change email"
            >
              <AppText variant="caption" tone="secondary">
                ← Change email
              </AppText>
            </Pressable>
            <Wordmark size="standard" />
          </View>

          <View style={styles.content}>
            <AppText variant="label" tone="cobalt">
              FIRST-TIME VERIFICATION
            </AppText>
            <AppText variant="pageHeading">Check your inbox</AppText>
            <AppText variant="body" tone="secondary">
              We sent a 6-digit code to {pendingEmail}. Check your inbox (or
              spam folder) to verify your email once.
            </AppText>

            <View style={styles.form}>
              <Input
                label="6-digit magic code"
                placeholder="123456"
                keyboardType="number-pad"
                maxLength={6}
                autoFocus
                value={code}
                onChangeText={(text) => {
                  const digitsOnly = text.replace(/\D/g, '').slice(0, 6);
                  setCode(digitsOnly);
                  if (localError) setLocalError(null);
                  if (storeError) clearError();
                }}
                onSubmitEditing={handleVerify}
                style={styles.codeInput}
                error={localError ?? storeError ?? undefined}
              />
            </View>

            {resentNote ? (
              <AppText variant="caption" tone="success">
                Fresh 6-digit code sent.
              </AppText>
            ) : null}
          </View>

          <View style={styles.footer}>
            <Button
              label="Verify & continue"
              onPress={handleVerify}
              loading={loading}
              disabled={code.length !== 6}
            />
            <View style={styles.resendBox}>
              <AppText variant="caption" tone="muted" style={styles.resendHelp}>
                Didn't receive it? Check your spam folder.
              </AppText>
              {cooldownSeconds > 0 ? (
                <AppText
                  variant="caption"
                  tone="secondary"
                  style={styles.cooldownText}
                >
                  Resend code in {cooldownSeconds}s
                </AppText>
              ) : (
                <Pressable
                  onPress={handleResend}
                  disabled={loading}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel="Resend verification code"
                >
                  <AppText variant="button" tone="cobalt">
                    Resend code
                  </AppText>
                </Pressable>
              )}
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
    paddingHorizontal: layout.screenPaddingX,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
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
  form: {
    marginTop: spacing.xs,
  },
  codeInput: {
    fontSize: 26,
    letterSpacing: 8,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  footer: {
    gap: spacing.md,
    paddingTop: spacing.xs,
  },
  resendBox: {
    alignItems: 'center',
    gap: 4,
    paddingTop: 2,
  },
  resendHelp: {
    textAlign: 'center',
  },
  cooldownText: {
    fontVariant: ['tabular-nums'],
    fontWeight: '600',
  },
});
