import { Redirect, useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Sparkles } from 'lucide-react-native';

import { StageNode } from '@/api/client';
import { AppText, Button, JourneyMapCanvas, Surface, Wordmark } from '@/components';
import { parseGuestSignalResult } from '@/features/games/signal/types';
import { triggerLightHaptic } from '@/lib/haptics';
import { soundController } from '@/lib/soundController';
import { useOnboardingStore } from '@/store/onboardingStore';
import { colors, layout, radius, spacing } from '@/theme';

export default function GuestJourneyPreviewScreen() {
  const router = useRouter();
  const guestResultJson = useOnboardingStore((s) => s.guestResultJson);
  const result = useMemo(
    () => parseGuestSignalResult(guestResultJson),
    [guestResultJson]
  );

  const previewStages: StageNode[] = useMemo(() => {
    if (!result) return [];
    return [
      {
        stage_number: 1,
        title: 'Signal — Stroop Interference',
        subtitle: 'Resist autopilot: identify the ink colour, not the word.',
        pillar: 'focus',
        duration_label: '1 min',
        xp_reward: 120,
        requires_pro: false,
        status: 'completed',
        best_score: result.accuracyPct,
      },
      {
        stage_number: 2,
        title: 'Constraint Deduction Matrix',
        subtitle: 'Chain multi-step clues together without reaching for a prompt.',
        pillar: 'logic',
        duration_label: '3 min',
        xp_reward: 180,
        requires_pro: false,
        status: 'current',
        best_score: null,
      },
      {
        stage_number: 3,
        title: 'First-Principles Reframe',
        subtitle: 'Weigh real-world trade-offs and synthesize an original decision.',
        pillar: 'synthesis',
        duration_label: '4 min',
        xp_reward: 250,
        requires_pro: false,
        status: 'locked',
        best_score: null,
      },
      {
        stage_number: 4,
        title: 'Adversarial Steelmanning',
        subtitle: 'Stress-test your own strongest belief from an opposing perspective.',
        pillar: 'focus',
        duration_label: '4 min',
        xp_reward: 300,
        requires_pro: true,
        status: 'pro_locked',
        best_score: null,
      },
      {
        stage_number: 5,
        title: 'Second-Order Consequence Map',
        subtitle: 'Trace ripple effects two moves ahead before committing.',
        pillar: 'logic',
        duration_label: '5 min',
        xp_reward: 350,
        requires_pro: true,
        status: 'pro_locked',
        best_score: null,
      },
    ];
  }, [result]);

  if (!result) {
    return <Redirect href="/welcome/signal" />;
  }

  const goToAuth = () => {
    soundController.play('button_tap');
    void triggerLightHaptic();
    router.push('/(auth)/email');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <Wordmark size="standard" />
          <View style={styles.xpPill}>
            <Sparkles size={14} color={colors.brand.cobalt} strokeWidth={2.3} />
            <AppText variant="caption" tone="cobalt">
              +{result.provisionalXp} XP earned
            </AppText>
          </View>
        </View>

        <View style={styles.sectionBanner}>
          <View style={styles.sectionBannerCopy}>
            <AppText variant="label" style={styles.bannerEyebrow}>
              STAGE 1 COMPLETE · 1 / 5
            </AppText>
            <AppText variant="sectionHeading" tone="inverse">
              Your journey has begun.
            </AppText>
            <AppText variant="supporting" style={styles.bannerSub}>
              Save your progress to unlock Stage 2 and keep getting sharper.
            </AppText>
          </View>
        </View>

        <JourneyMapCanvas
          stages={previewStages}
          noodleCaption="Stage 2 awaits!"
          onStagePress={goToAuth}
        />

        <Surface tone="surface" style={styles.saveCard}>
          <AppText variant="cardHeading">
            Save your progress & keep getting smarter
          </AppText>
          <AppText variant="supporting" tone="secondary">
            Verify your email once to bank your {result.provisionalXp} XP,
            set your baseline, and continue onto Stage 2.
          </AppText>
          <View style={styles.ctaStack}>
            <Button label="Save progress & continue →" onPress={goToAuth} />
            <Button
              label="Already have an account? Sign in"
              variant="ghost"
              onPress={goToAuth}
            />
          </View>
        </Surface>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  container: {
    paddingHorizontal: layout.screenPaddingX,
    paddingTop: spacing.base,
    paddingBottom: spacing['3xl'],
    gap: spacing.lg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  xpPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.background.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
  },
  sectionBanner: {
    backgroundColor: colors.brand.cobalt,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  sectionBannerCopy: {
    gap: 4,
  },
  bannerEyebrow: {
    color: colors.brand.mustard,
  },
  bannerSub: {
    color: colors.interactive.primarySubtle,
  },
  saveCard: {
    gap: spacing.sm,
    borderWidth: 1.5,
    borderColor: colors.brand.ink,
  },
  ctaStack: {
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
});
