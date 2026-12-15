import Constants from 'expo-constants';
import * as ExpoLinking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import {
  AppState,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, ShieldCheck, Sparkles, X } from 'lucide-react-native';

import {
  confirmCheckoutSessionApi,
  createCheckoutSessionApi,
} from '@/api/client';
import {
  AppText,
  Button,
  LoadingOverlay,
  Surface,
  Wordmark,
} from '@/components';
import { NoodleBadge } from '@/illustrations';
import { useAuthStore } from '@/store/authStore';
import { useProgressStore } from '@/store/progressStore';
import { colors, radius, spacing, useResponsiveLayout } from '@/theme';

const BENEFITS = [
  'Unlock Stages 3, 4, and 5 immediately on your journey path',
  'Every new cognitive game and challenge we ship in the future',
  'One-time payment, zero subscriptions or recurring charges',
];

/** Where Stripe's return page sends people: back into Expo Go while testing, else the app. */
function getCheckoutReturnUrl(): string {
  const host = Constants.expoConfig?.hostUri;
  if (__DEV__ && Platform.OS !== 'web' && host) {
    // Tunnels are HTTPS, which Expo Go opens with exps://
    const scheme = host.includes('.on.expo.app') ? 'exps' : 'exp';
    return `${scheme}://${host.replace(/\/.*$/, '')}/--/paywall`;
  }
  return ExpoLinking.createURL('/paywall');
}

export default function PaywallScreen() {
  const router = useRouter();
  const { session_id: returnedSessionId, checkout } = useLocalSearchParams<{
    session_id?: string;
    checkout?: string;
  }>();
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const markLifetimePro = useAuthStore((s) => s.markLifetimePro);

  const timeline = useProgressStore((s) => s.timeline);
  const loadTimeline = useProgressStore((s) => s.loadTimeline);

  const { screenPaddingX, formColumnStyle } = useResponsiveLayout();
  const [pendingSessionId, setPendingSessionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const unlocked = Boolean(user?.is_lifetime_pro || timeline?.is_lifetime_pro);
  const verifyInFlightRef = useRef(false);
  const [error, setError] = useState<string | null>(null);

  const verifyPendingSession = useCallback(
    async (sessionId: string) => {
      if (!token || verifyInFlightRef.current) return;
      verifyInFlightRef.current = true;
      setVerifying(true);
      setError(null);
      try {
        const res = await confirmCheckoutSessionApi(token, sessionId);
        if (res.is_lifetime_pro) {
          markLifetimePro();
          setPendingSessionId(null);
          void loadTimeline();
        } else {
          setError(
            'Payment not confirmed yet. Complete checkout in Stripe, then tap verify.'
          );
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Could not verify payment'
        );
      } finally {
        verifyInFlightRef.current = false;
        setVerifying(false);
      }
    },
    [token, markLifetimePro, loadTimeline]
  );

  // Auto-verify as soon as the user returns from Stripe Checkout to the app
  useEffect(() => {
    if (!pendingSessionId || unlocked) return;

    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void verifyPendingSession(pendingSessionId);
      }
    });

    return () => sub.remove();
  }, [pendingSessionId, unlocked, verifyPendingSession]);

  // Android may have restarted the app while Stripe was open: the return link still
  // carries the session, so finish the unlock from that
  useEffect(() => {
    if (checkout !== 'success' || !returnedSessionId || unlocked) return;
    void verifyPendingSession(returnedSessionId);
  }, [checkout, returnedSessionId, unlocked, verifyPendingSession]);

  if (!user || !token) {
    return <Redirect href="/" />;
  }

  const gainPct = timeline?.mental_power_gain_pct ?? 24;
  const completedCount = timeline?.completed_stages_count ?? 0;

  const handleStartCheckout = async () => {
    setLoading(true);
    setError(null);
    try {
      const returnUrl = getCheckoutReturnUrl();
      const session = await createCheckoutSessionApi(token, returnUrl);
      setPendingSessionId(session.session_id);

      if (Platform.OS === 'web') {
        await Linking.openURL(session.checkout_url);
      } else {
        const result = await WebBrowser.openAuthSessionAsync(
          session.checkout_url,
          returnUrl
        );
        if (result.type === 'success' || result.type === 'dismiss') {
          await verifyPendingSession(session.session_id);
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to start Stripe Checkout'
      );
    } finally {
      setLoading(false);
    }
  };

  if (unlocked) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={[
            styles.container,
            { paddingHorizontal: screenPaddingX },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.column, formColumnStyle]}>
            <View style={styles.topRow}>
              <Wordmark size="standard" />
              <View style={styles.proPill}>
                <AppText variant="label" tone="inverse">
                  LIFETIME PRO
                </AppText>
              </View>
            </View>

            <View style={styles.unlockedBody}>
              <NoodleBadge size={104} />
              <AppText variant="label" tone="success">
                UNLOCKED FOR LIFE
              </AppText>
              <AppText variant="heroHeading">Welcome to Lifetime Pro.</AppText>
              <AppText variant="body" tone="secondary">
                Stages 3, 4, and 5 plus every future rewire. game are now unlocked
                on {user.email}.
              </AppText>
            </View>

            <View style={styles.footer}>
              <Button
                label="Continue to my path →"
                onPress={() => router.replace('/(main)/home')}
              />
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingHorizontal: screenPaddingX },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.column, formColumnStyle]}>
          {/* Top Bar */}
        <View style={styles.topRow}>
          <Wordmark size="standard" />
          <Pressable
            onPress={() => router.back()}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Close paywall"
            style={styles.closeBtn}
          >
            <X size={20} color={colors.text.secondary} strokeWidth={2.2} />
          </Pressable>
        </View>

        {/* Endowed Progress + Noodle */}
        <View style={styles.heroBlock}>
          <View style={styles.noodleRow}>
            <NoodleBadge size={76} />
            <View style={styles.flex}>
              <AppText variant="label" tone="cobalt">
                {completedCount >= 2
                  ? `YOU'RE ALREADY +${gainPct}% SHARPER`
                  : 'LIFETIME UNLOCK'}
              </AppText>
              <AppText variant="pageHeading">
                Pay once. Think for life.
              </AppText>
            </View>
          </View>
          <AppText variant="body" tone="secondary">
            {completedCount >= 2
              ? 'You finished the first two stages. Unlock the rest of your path and keep every future game for life.'
              : 'Unlock all stages beyond Stage 2 and keep every future rewire. game forever with a single payment.'}
          </AppText>
        </View>

        {/* Plan Comparison Card */}
        <Surface tone="stone" style={styles.contrastCard}>
          <AppText variant="label" tone="secondary">
            WHAT YOU UNLOCK
          </AppText>
          <View style={styles.contrastGrid}>
            <View style={styles.contrastCol}>
              <AppText variant="caption" tone="muted">
                FREE
              </AppText>
              <AppText variant="cardHeading">Stages 1 & 2</AppText>
              <AppText variant="supporting" tone="secondary">
                circuit. & echo.
              </AppText>
            </View>
            <View style={styles.contrastDivider} />
            <View style={styles.contrastCol}>
              <AppText variant="caption" tone="cobalt">
                LIFETIME PRO
              </AppText>
              <AppText variant="cardHeading" tone="cobalt">
                All Stages
              </AppText>
              <AppText variant="supporting" tone="primary">
                Stages 3+ forever
              </AppText>
            </View>
          </View>
        </Surface>

        {/* Value Stack + Price Anchor */}
        <Surface tone="surface" style={styles.offerCard}>
          <View style={styles.priceHeader}>
            <View style={styles.noSubBadge}>
              <Sparkles size={13} color={colors.brand.ink} strokeWidth={2.2} />
              <AppText variant="label" tone="primary">
                NO SUBSCRIPTION · ONE-TIME
              </AppText>
            </View>
            <View style={styles.priceValueRow}>
              <AppText variant="stat">$29</AppText>
              <AppText variant="supporting" tone="muted">
                USD · forever
              </AppText>
            </View>
          </View>

          <View style={styles.benefitsList}>
            {BENEFITS.map((item) => (
              <View key={item} style={styles.benefitRow}>
                <View style={styles.checkBadge}>
                  <Check size={14} color={colors.text.inverse} strokeWidth={2.8} />
                </View>
                <AppText variant="supporting" tone="primary" style={styles.flex}>
                  {item}
                </AppText>
              </View>
            ))}
          </View>
        </Surface>

        {/* Pending Stripe Checkout Verification Card */}
        {pendingSessionId ? (
          <Surface tone="surface" style={styles.pendingCard}>
            <AppText variant="label" tone="cobalt">
              STRIPE CHECKOUT OPENED (TEST MODE)
            </AppText>
            <AppText variant="supporting" tone="secondary">
              Use test card 4242 4242 4242 4242 (any future expiry & CVC). Once
              paid, tap below to unlock Stages 3+ immediately.
            </AppText>
            <Button
              label="I’ve completed payment, unlock now"
              onPress={() => void verifyPendingSession(pendingSessionId)}
              loading={verifying}
            />
          </Surface>
        ) : null}

        {error ? (
          <AppText variant="caption" tone="error">
            {error}
          </AppText>
        ) : null}

        {/* Primary Checkout CTA */}
        <View style={styles.footer}>
          <Button
            label={
              pendingSessionId
                ? 'Re-open Stripe Checkout'
                : 'Unlock Lifetime Pro ($29)'
            }
            variant={pendingSessionId ? 'secondary' : 'primary'}
            onPress={handleStartCheckout}
            loading={loading}
          />
            <View style={styles.trustRow}>
              <ShieldCheck size={15} color={colors.text.muted} strokeWidth={2} />
              <AppText variant="caption" tone="muted" style={styles.trustText}>
                Secured by Stripe Checkout (Test Mode) · Instant unlock
              </AppText>
            </View>
          </View>
        </View>
      </ScrollView>
      {verifying ? <LoadingOverlay label="Confirming your payment..." /> : null}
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
    paddingTop: spacing.base,
    paddingBottom: spacing['2xl'],
  },
  column: {
    flexGrow: 1,
    justifyContent: 'space-between',
    gap: spacing.lg,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeBtn: {
    padding: 6,
  },
  proPill: {
    backgroundColor: colors.brand.cobalt,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  heroBlock: {
    gap: spacing.md,
  },
  noodleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.base,
  },
  contrastCard: {
    gap: spacing.md,
  },
  contrastGrid: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  contrastCol: {
    flex: 1,
    gap: 3,
  },
  contrastDivider: {
    width: 1,
    height: 54,
    backgroundColor: colors.border.default,
    marginHorizontal: spacing.base,
  },
  offerCard: {
    gap: spacing.base,
  },
  priceHeader: {
    gap: spacing.sm,
  },
  priceValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.xs,
  },
  noSubBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.brand.mustard,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  benefitsList: {
    gap: spacing.md,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  checkBadge: {
    width: 22,
    height: 22,
    borderRadius: radius.full,
    backgroundColor: colors.brand.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  pendingCard: {
    gap: spacing.md,
    borderColor: colors.brand.cobalt,
    borderWidth: 1.5,
  },
  unlockedBody: {
    gap: spacing.base,
    marginVertical: spacing.xl,
  },
  footer: {
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  trustText: {
    flexShrink: 1,
    textAlign: 'center',
  },
});
