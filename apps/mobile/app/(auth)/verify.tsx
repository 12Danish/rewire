import React, { useEffect, useRef, useState } from 'react';
import { Redirect, useRouter } from 'expo-router';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Button, Wordmark } from '@/components';
import { useAuthStore } from '@/store/authStore';
import { colors, radius, spacing, useResponsiveLayout } from '@/theme';

const RESEND_COOLDOWN_SECONDS = 30;
const OTP_SLOTS = [0, 1, 2, 3, 4, 5] as const;

export default function VerifyCodeScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const pendingEmail = useAuthStore((s) => s.pendingEmail);
  const loading = useAuthStore((s) => s.loading);
  const storeError = useAuthStore((s) => s.error);
  const verifyCode = useAuthStore((s) => s.verifyCode);
  const resendCode = useAuthStore((s) => s.resendCode);
  const clearError = useAuthStore((s) => s.clearError);

  const { isSmallWidth, isTablet, screenPaddingX, formColumnStyle } =
    useResponsiveLayout();
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [code, setCode] = useState('');
  const [focused, setFocused] = useState(true);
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

  const errorText = localError ?? storeError ?? undefined;
  const activeSlotIndex = Math.min(code.length, 5);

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
              <AppText variant="caption" tone="secondary" style={styles.fieldLabel}>
                6-digit verification code
              </AppText>

              {/* Crisp 6-box non-scrolling OTP field */}
              <Pressable
                onPress={() => inputRef.current?.focus()}
                accessibilityRole="button"
                accessibilityLabel="Enter 6-digit verification code"
                style={[styles.otpWrapper, isTablet && styles.otpWrapperTablet]}
              >
                <View
                  pointerEvents="none"
                  style={[styles.otpRow, isSmallWidth && styles.otpRowCompact]}
                >
                  {OTP_SLOTS.map((idx) => {
                    const digit = code[idx] ?? '';
                    const isActive = focused && idx === activeSlotIndex;
                    return (
                      <View
                        key={idx}
                        style={[
                          styles.otpBox,
                          isSmallWidth && styles.otpBoxCompact,
                          isActive && styles.otpBoxActive,
                          Boolean(errorText) && styles.otpBoxError,
                        ]}
                      >
                        <AppText
                          variant="sectionHeading"
                          tone={digit ? 'primary' : 'muted'}
                          style={styles.otpDigit}
                        >
                          {digit || '·'}
                        </AppText>
                      </View>
                    );
                  })}
                </View>

                <TextInput
                  ref={inputRef}
                  value={code}
                  onChangeText={(text) => {
                    const digitsOnly = text.replace(/\D/g, '').slice(0, 6);
                    setCode(digitsOnly);
                    if (localError) setLocalError(null);
                    if (storeError) clearError();
                  }}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                  onSubmitEditing={handleVerify}
                  keyboardType="number-pad"
                  textContentType="oneTimeCode"
                  autoComplete="one-time-code"
                  maxLength={6}
                  autoFocus
                  caretHidden
                  scrollEnabled={false}
                  multiline={false}
                  style={styles.hiddenInput}
                />
              </Pressable>

              {errorText ? (
                <AppText variant="caption" tone="error" style={styles.errorText}>
                  {errorText}
                </AppText>
              ) : null}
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
  form: {
    marginTop: spacing.sm,
    gap: spacing.xs,
  },
  fieldLabel: {
    fontWeight: '600',
  },
  otpWrapper: {
    position: 'relative',
    width: '100%',
  },
  otpWrapperTablet: {
    maxWidth: 420,
  },
  otpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  otpRowCompact: {
    gap: 6,
  },
  otpBox: {
    flex: 1,
    height: 58,
    borderRadius: radius.md,
    backgroundColor: colors.background.surface,
    borderWidth: 1.5,
    borderColor: colors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpBoxCompact: {
    height: 52,
  },
  otpBoxActive: {
    borderColor: colors.brand.cobalt,
    borderWidth: 2,
    backgroundColor: colors.interactive.primarySubtle,
  },
  otpBoxError: {
    borderColor: colors.feedback.error,
  },
  otpDigit: {
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  hiddenInput: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0.01,
    color: 'transparent',
  },
  errorText: {
    marginTop: 2,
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
