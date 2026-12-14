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
import { useAuthStore } from '@/store/authStore';
import { colors, layout, spacing } from '@/theme';

export default function VerifyCodeScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const pendingEmail = useAuthStore((s) => s.pendingEmail);
  const emailSent = useAuthStore((s) => s.emailSent);
  const devCode = useAuthStore((s) => s.devCode);
  const loading = useAuthStore((s) => s.loading);
  const storeError = useAuthStore((s) => s.error);
  const verifyCode = useAuthStore((s) => s.verifyCode);
  const resendCode = useAuthStore((s) => s.resendCode);
  const clearError = useAuthStore((s) => s.clearError);

  const [code, setCode] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [resentNote, setResentNote] = useState(false);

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
    setResentNote(false);
    clearError();
    try {
      await resendCode();
      setResentNote(true);
    } catch {
      // error captured in store
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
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
              {emailSent
                ? `We sent a 6-digit code to ${pendingEmail}. You’ll only need to verify once.`
                : `Enter the 6-digit code for ${pendingEmail}. You’ll only need to verify once.`}
            </AppText>

            {devCode ? (
              <Surface tone="stone" style={styles.devBanner}>
                <View style={styles.flex}>
                  <AppText variant="label" tone="secondary">
                    DEV MODE (NO RESEND KEY SET)
                  </AppText>
                  <AppText variant="cardHeading" tone="cobalt">
                    Code: {devCode}
                  </AppText>
                </View>
                <Pressable
                  onPress={() => {
                    setCode(devCode);
                    setLocalError(null);
                    clearError();
                  }}
                  hitSlop={8}
                >
                  <AppText variant="button" tone="cobalt">
                    Fill
                  </AppText>
                </Pressable>
              </Surface>
            ) : null}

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
            <Button
              label="Resend code"
              variant="ghost"
              onPress={handleResend}
              disabled={loading}
            />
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
    paddingTop: spacing.base,
    paddingBottom: spacing['2xl'],
    justifyContent: 'space-between',
    gap: spacing.xl,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  content: {
    gap: spacing.md,
  },
  devBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  form: {
    marginTop: spacing.sm,
  },
  codeInput: {
    fontSize: 26,
    letterSpacing: 8,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  footer: {
    gap: spacing.sm,
    paddingTop: spacing.base,
  },
});
