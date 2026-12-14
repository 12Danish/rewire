import { Href, Redirect, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Button, StarRewardBurst, Surface, Wordmark } from '@/components';
import { AnimatedNoodle } from '@/features/awakening/components/AnimatedNoodle';
import { parseGuestSignalResult } from '@/features/games/signal/types';
import { getStars } from '@/features/journey/stageMeta';
import { triggerLightHaptic, triggerSuccessHaptic } from '@/lib/haptics';
import { soundController } from '@/lib/soundController';
import { useOnboardingStore } from '@/store/onboardingStore';
import { colors, layout, radius, spacing } from '@/theme';

export default function FirstSparkScreen() {
  const router = useRouter();
  const reducedMotion = Boolean(useReducedMotion());
  const guestResultJson = useOnboardingStore((s) => s.guestResultJson);
  const soundMuted = useOnboardingStore((s) => s.soundMuted);
  const result = useMemo(
    () => parseGuestSignalResult(guestResultJson),
    [guestResultJson]
  );

  const playedRef = useRef(false);
  const heroScale = useSharedValue(reducedMotion ? 1 : 0.78);
  const heroTranslateY = useSharedValue(reducedMotion ? 0 : 22);
  const heroOpacity = useSharedValue(reducedMotion ? 1 : 0);

  useEffect(() => {
    if (!result || playedRef.current) return;
    playedRef.current = true;

    void soundController.preloadAll();
    soundController.setMuted(soundMuted);
    soundController.play('exercise_complete');
    void triggerSuccessHaptic(reducedMotion);

    if (!reducedMotion) {
      heroOpacity.value = withTiming(1, { duration: 240 });
      heroScale.value = withSpring(1, { damping: 12, stiffness: 180, mass: 0.9 });
      heroTranslateY.value = withSpring(0, { damping: 14, stiffness: 170 });
    }
  }, [result, soundMuted, reducedMotion, heroOpacity, heroScale, heroTranslateY]);

  const noodleAnimStyle = useAnimatedStyle(() => ({
    opacity: heroOpacity.value,
    transform: [
      { translateY: heroTranslateY.value },
      { scale: heroScale.value },
    ],
  }));

  if (!result) {
    return <Redirect href="/welcome/signal" />;
  }

  const secondsText = `${(result.durationMs / 1000).toFixed(1)}s`;
  const earnedStars = getStars(result.accuracyPct);

  const handleContinue = () => {
    soundController.play('button_tap');
    void triggerLightHaptic(reducedMotion);
    router.replace('/welcome/preview' as Href);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
          <Wordmark size="standard" />
          <View style={styles.completePill}>
            <AppText variant="label" tone="inverse">
              STAGE 1 COMPLETE
            </AppText>
          </View>
        </View>

        <View style={styles.body}>
          <Animated.View style={[styles.noodleWrap, noodleAnimStyle]}>
            <AnimatedNoodle size={160} pose="celebrate" includeCelebrate />
          </Animated.View>

          <StarRewardBurst stars={earnedStars} size={42} />

          <View style={styles.headlineWrap}>
            <AppText variant="pageHeading" style={styles.centerText}>
              Your first spark.
            </AppText>
            <AppText
              variant="body"
              tone="secondary"
              style={[styles.centerText, styles.subtitle]}
            >
              You just completed your first cognitive workout.
            </AppText>
          </View>

          <Surface tone="surface" style={styles.metricsCard}>
            <View style={styles.metricsRow}>
              <View style={styles.metricCol}>
                <AppText variant="sectionHeading" tone="cobalt" numberOfLines={1}>
                  {earnedStars}/3
                </AppText>
                <AppText variant="caption" tone="muted" numberOfLines={1}>
                  {result.roundsCorrect}/{result.roundsTotal} sharp
                </AppText>
              </View>
              <View style={styles.divider} />
              <View style={styles.metricCol}>
                <AppText variant="sectionHeading" tone="primary" numberOfLines={1}>
                  {secondsText}
                </AppText>
                <AppText variant="caption" tone="muted" numberOfLines={1}>
                  Time
                </AppText>
              </View>
              <View style={styles.divider} />
              <View style={styles.metricCol}>
                <AppText variant="sectionHeading" tone="success" numberOfLines={1}>
                  +{result.provisionalXp}
                </AppText>
                <AppText variant="caption" tone="muted" numberOfLines={1}>
                  XP earned
                </AppText>
              </View>
            </View>
          </Surface>

          <Surface tone="stone" style={styles.pillarCard}>
            <View style={styles.pillarHeader}>
              <View style={styles.pillarDot} />
              <AppText variant="label" tone="cobalt">
                PILLAR ACTIVATED
              </AppText>
            </View>
            <AppText variant="cardHeading">Focus & Signal</AppText>
            <AppText variant="supporting" tone="secondary">
              You overruled autopilot and filtered signal from noise. Keep this
              streak alive to unlock Structured Logic next.
            </AppText>
          </Surface>
        </View>

        <View style={styles.footer}>
          <Button label="See your journey →" onPress={handleContinue} />
        </View>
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
    flexGrow: 1,
    paddingHorizontal: layout.screenPaddingX,
    paddingTop: spacing.base,
    paddingBottom: spacing['2xl'],
    justifyContent: 'space-between',
    gap: spacing.xl,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  completePill: {
    backgroundColor: colors.feedback.success,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  body: {
    alignItems: 'center',
    gap: spacing.lg,
  },
  noodleWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  headlineWrap: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  centerText: {
    textAlign: 'center',
  },
  subtitle: {
    maxWidth: 300,
  },
  metricsCard: {
    width: '100%',
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricCol: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 4,
  },
  divider: {
    width: 1,
    height: 36,
    backgroundColor: colors.border.default,
  },
  pillarCard: {
    width: '100%',
    gap: spacing.xs,
  },
  pillarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  pillarDot: {
    width: 10,
    height: 10,
    borderRadius: radius.full,
    backgroundColor: colors.neural.active,
  },
  footer: {
    paddingTop: spacing.sm,
  },
});
