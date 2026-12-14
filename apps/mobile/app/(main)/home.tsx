import React, { useCallback, useEffect } from 'react';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Flame, Sparkles } from 'lucide-react-native';

import { StageNode } from '@/api/client';
import { AppText, Button, JourneyMapCanvas, Surface, Wordmark } from '@/components';
import { NoodleBadge } from '@/illustrations';
import { useAuthStore } from '@/store/authStore';
import { useOnboardingStore } from '@/store/onboardingStore';
import { useProgressStore } from '@/store/progressStore';
import { colors, layout, radius, spacing } from '@/theme';

export default function JourneyMapScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const guestResultJson = useOnboardingStore((s) => s.guestResultJson);
  const guestResultSynced = useOnboardingStore((s) => s.guestResultSynced);
  const syncPendingGuestResult = useOnboardingStore((s) => s.syncPendingGuestResult);
  const timeline = useProgressStore((s) => s.timeline);
  const loading = useProgressStore((s) => s.loading);
  const error = useProgressStore((s) => s.error);
  const loadTimeline = useProgressStore((s) => s.loadTimeline);

  useEffect(() => {
    if (user) {
      void loadTimeline();
    }
  }, [user, loadTimeline]);

  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      void (async () => {
        if (token && guestResultJson && !guestResultSynced) {
          await syncPendingGuestResult(token);
        }
        await loadTimeline();
      })();
    }, [user, token, guestResultJson, guestResultSynced, syncPendingGuestResult, loadTimeline])
  );

  if (!user) {
    return <Redirect href="/" />;
  }

  if (!user.has_completed_diagnostic) {
    return <Redirect href="/(onboarding)/diagnostic" />;
  }

  const handleStagePress = (stage: StageNode) => {
    if (stage.status === 'pro_locked') {
      router.push('/paywall');
      return;
    }
    if (stage.status === 'locked') {
      return;
    }
    router.push(`/exercise/${stage.stage_number}`);
  };

  const clarityScore = timeline?.clarity_score ?? 42;
  const gainPct = timeline?.mental_power_gain_pct ?? 0;
  const isPro = Boolean(timeline?.is_lifetime_pro || user.is_lifetime_pro);
  const stages = timeline?.stages ?? [];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Metrics Bar */}
        <View style={styles.topBar}>
          <Wordmark size="standard" />
          <View style={styles.topMetrics}>
            <Pressable
              onPress={() => router.push('/(main)/stats')}
              style={styles.metricChip}
            >
              <Flame size={15} color={colors.brand.vermilion} strokeWidth={2.2} />
              <AppText variant="caption">
                {timeline?.streak_days ?? user.streak_days}d
              </AppText>
            </Pressable>
            <Pressable
              onPress={() => router.push('/(main)/stats')}
              style={styles.metricChip}
            >
              <Sparkles size={15} color={colors.brand.cobalt} strokeWidth={2.2} />
              <AppText variant="caption" tone="cobalt">
                {timeline?.clarity_points ?? user.clarity_points} XP
              </AppText>
            </Pressable>
            <Pressable
              onPress={() => {
                if (!isPro) router.push('/paywall');
              }}
              style={[styles.planChip, isPro && styles.planChipPro]}
            >
              <AppText variant="label" tone={isPro ? 'inverse' : 'primary'}>
                {isPro ? 'PRO' : 'FREE'}
              </AppText>
            </Pressable>
          </View>
        </View>

        {/* Bauhaus Section Header Banner */}
        <View style={styles.sectionBanner}>
          <View style={styles.sectionBannerCopy}>
            <AppText variant="label" style={styles.bannerEyebrow}>
              SECTION 1 · COGNITIVE FITNESS
            </AppText>
            <AppText variant="sectionHeading" tone="inverse">
              Break AI Autopilot
            </AppText>
            <AppText variant="supporting" style={styles.bannerSub}>
              Clarity {clarityScore}%
              {gainPct > 0 ? ` (+${gainPct}% sharper)` : ''} ·{' '}
              {isPro ? 'Unlimited daily workouts' : '2 free / week'}
            </AppText>
          </View>
          <View style={styles.bannerRightCircle}>
            <AppText variant="cardHeading" tone="primary">
              {timeline?.completed_stages_count ?? 0}/{stages.length || 5}
            </AppText>
          </View>
        </View>

        {/* Post-Stage-3 Paywall Nudge */}
        {timeline?.should_show_paywall ? (
          <Surface tone="stone" style={styles.paywallBanner}>
            <View style={styles.paywallRow}>
              <NoodleBadge size={60} />
              <View style={styles.flex}>
                <AppText variant="label" tone="cobalt">
                  DON’T LOSE YOUR MOMENTUM
                </AppText>
                <AppText variant="cardHeading">
                  Already +{gainPct}% sharper across 3 stages.
                </AppText>
              </View>
            </View>
            <Button
              label="Unlock Lifetime Pro — $29"
              onPress={() => router.push('/paywall')}
            />
          </Surface>
        ) : null}

        {/* Winding Bauhaus Journey Map */}
        {loading && !timeline ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={colors.brand.cobalt} />
          </View>
        ) : error && !timeline ? (
          <Surface tone="surface" style={styles.errorBox}>
            <AppText variant="body" tone="error">
              {error}
            </AppText>
            <Button
              label="Retry"
              variant="secondary"
              onPress={() => void loadTimeline()}
            />
          </Surface>
        ) : (
          <JourneyMapCanvas stages={stages} onStagePress={handleStagePress} />
        )}
      </ScrollView>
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
    paddingHorizontal: layout.screenPaddingX,
    paddingTop: spacing.sm,
    paddingBottom: spacing['3xl'],
    gap: spacing.lg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topMetrics: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  metricChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.background.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  planChip: {
    backgroundColor: colors.brand.mustard,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  planChipPro: {
    backgroundColor: colors.brand.cobalt,
  },
  sectionBanner: {
    backgroundColor: colors.brand.cobalt,
    borderRadius: radius.lg,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  sectionBannerCopy: {
    flex: 1,
    gap: 3,
  },
  bannerEyebrow: {
    color: colors.brand.mustard,
  },
  bannerSub: {
    color: colors.interactive.primarySubtle,
  },
  bannerRightCircle: {
    width: 52,
    height: 52,
    borderRadius: radius.full,
    backgroundColor: colors.brand.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paywallBanner: {
    gap: spacing.md,
  },
  paywallRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  loadingBox: {
    paddingVertical: spacing['3xl'],
    alignItems: 'center',
  },
  errorBox: {
    gap: spacing.md,
  },
});
