import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StageNode } from '@/api/client';
import { AppText, Button, Surface } from '@/components';
import {
  GuestCircuitResult,
  parseGuestCircuitResult,
} from '@/games/circuit/types';
import {
  ChapterProgressBanner,
  GuestSaveSheet,
  JourneyCanvas,
  JourneyHeader,
  StagePreviewSheet,
  getStars,
} from '@/features/journey';
import { triggerLightHaptic, triggerSelectionHaptic } from '@/lib/haptics';
import { soundController } from '@/lib/soundController';
import { useOnboardingStore } from '@/store/onboardingStore';
import { colors, spacing, useResponsiveLayout } from '@/theme';

const DEV_PREVIEW_SAMPLE: GuestCircuitResult = {
  schemaVersion: 2,
  attemptId: '00000000-0000-4000-8000-000000000001',
  gameType: 'circuit',
  puzzleId: 'circuit_001',
  puzzleVersion: 1,
  moves: [],
  moveCount: 8,
  elapsedMs: 24200,
  earnedStars: 3,
  normalizedScore: 100,
  provisionalXp: 120,
  completedAt: '2026-12-14T14:00:00.000Z',
};

export default function GuestJourneyPreviewScreen() {
  const router = useRouter();
  const { dev_preview } = useLocalSearchParams<{ dev_preview?: string }>();
  const guestResultJson = useOnboardingStore((s) => s.guestResultJson);

  const { width: winWidth, screenPaddingX, dashboardColumnStyle } =
    useResponsiveLayout();
  const [containerWidth, setContainerWidth] = useState(winWidth);
  const [selectedStage, setSelectedStage] = useState<StageNode | null>(null);
  const [showSavePrompt, setShowSavePrompt] = useState(false);
  const promptShownRef = useRef(false);

  const result = useMemo(() => {
    const parsed = parseGuestCircuitResult(guestResultJson);
    if (parsed) return parsed;
    if (__DEV__ && dev_preview === '1') return DEV_PREVIEW_SAMPLE;
    return null;
  }, [guestResultJson, dev_preview]);

  const stage1Skipped = Boolean(result?.skipped);
  const stage1Stars =
    result && !stage1Skipped
      ? result.earnedStars || getStars(result.normalizedScore)
      : 0;
  const stage1Passed = stage1Stars > 0;
  const stage1UnlockedNext = stage1Passed || stage1Skipped;

  useEffect(() => {
    if (!result || !stage1UnlockedNext || promptShownRef.current || selectedStage) return;

    const timer = setTimeout(() => {
      if (promptShownRef.current) return;
      promptShownRef.current = true;
      soundController.play('cta_arrive');
      void triggerLightHaptic();
      setShowSavePrompt(true);
    }, 1500);

    return () => clearTimeout(timer);
  }, [result, stage1UnlockedNext, selectedStage]);

  const previewStages: StageNode[] = useMemo(() => {
    if (!result) return [];
    return [
      {
        stage_number: 1,
        title: 'circuit.',
        subtitle: 'Every connection counts. Rotate tiles to power the bulb.',
        pillar: 'focus',
        duration_label: '',
        xp_reward: 120,
        requires_pro: false,
        status: stage1Passed ? 'completed' : stage1Skipped ? 'skipped' : 'current',
        best_score: stage1Passed ? result.normalizedScore : stage1Skipped ? 0 : null,
        best_stars: stage1Stars,
        max_stars: 3,
      },
      {
        stage_number: 2,
        title: 'echo.',
        subtitle: 'Every thought leaves a trace. Remember the path.',
        pillar: 'logic',
        duration_label: '',
        xp_reward: 180,
        requires_pro: false,
        status: stage1UnlockedNext ? 'current' : 'locked',
        best_score: null,
      },
      {
        stage_number: 3,
        title: 'impulse.',
        subtitle: 'Interpret the rule and resist autopilot. Unlock with Lifetime Pro.',
        pillar: 'synthesis',
        duration_label: '',
        xp_reward: 250,
        requires_pro: true,
        status: 'pro_locked',
        best_score: null,
      },
      {
        stage_number: 4,
        title: 'Steelman.',
        subtitle: 'Stress-test your own strongest belief from an opposing perspective.',
        pillar: 'focus',
        duration_label: '',
        xp_reward: 300,
        requires_pro: true,
        status: 'pro_locked',
        best_score: null,
      },
      {
        stage_number: 5,
        title: 'Consequences.',
        subtitle: 'Trace ripple effects two moves ahead before committing.',
        pillar: 'logic',
        duration_label: '',
        xp_reward: 350,
        requires_pro: true,
        status: 'pro_locked',
        best_score: null,
      },
    ];
  }, [result, stage1Passed, stage1Skipped, stage1UnlockedNext, stage1Stars]);

  if (!result) {
    return <Redirect href="/welcome/circuit" />;
  }

  const goToAuth = () => {
    setShowSavePrompt(false);
    setSelectedStage(null);
    soundController.play('button_tap');
    void triggerLightHaptic();
    router.push('/(auth)/email');
  };

  const replayStage1 = () => {
    setShowSavePrompt(false);
    setSelectedStage(null);
    soundController.play('button_tap');
    void triggerLightHaptic();
    router.replace('/welcome/circuit');
  };

  const handleStagePress = (stage: StageNode) => {
    promptShownRef.current = true;
    setShowSavePrompt(false);
    soundController.play('button_tap');
    void triggerSelectionHaptic();
    setSelectedStage(stage);
  };

  const displayXp = stage1Passed ? result.provisionalXp : 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <JourneyHeader
        xp={displayXp}
        isGuest
        onPressSignIn={goToAuth}
      />

      <View
        style={styles.scrollHost}
        onLayout={(e) => {
          const w = e.nativeEvent.layout.width;
          if (w > 0) setContainerWidth(w);
        }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <ChapterProgressBanner
            completedCount={stage1Passed ? 1 : 0}
            totalCount={previewStages.length}
            earnedStars={stage1Stars}
            maxStars={previewStages.length * 3}
            subCopy={
              stage1Passed
                ? 'Save your progress to unlock Stage 2 and keep your XP.'
                : stage1Skipped
                  ? 'Sign up to continue onto Stage 2 or replay circuit. anytime.'
                  : 'Earn at least 1 star on Stage 1 to unlock Stage 2.'
            }
          />

          <JourneyCanvas
            stages={previewStages}
            availableWidth={containerWidth}
            onStagePress={handleStagePress}
          />

          <View style={[styles.saveCardWrap, { paddingHorizontal: screenPaddingX }]}>
            {stage1Passed ? (
              <Surface tone="surface" style={[styles.saveCard, dashboardColumnStyle]}>
                <AppText variant="cardHeading">
                  Save your progress & keep thinking
                </AppText>
                <AppText variant="supporting" tone="secondary">
                  Verify your email once to bank your {result.provisionalXp} XP, find
                  your starting point, and step into Stage 2.
                </AppText>
                <View style={styles.ctaStack}>
                  <Button label="Save progress & continue →" onPress={goToAuth} />
                  <Button
                    label="I already have an account"
                    variant="ghost"
                    onPress={goToAuth}
                  />
                </View>
              </Surface>
            ) : stage1Skipped ? (
              <Surface tone="surface" style={[styles.saveCard, dashboardColumnStyle]}>
                <AppText variant="cardHeading">
                  Sign up to continue your path
                </AppText>
                <AppText variant="supporting" tone="secondary">
                  Verify your email once to continue onto Stage 2, save your
                  progress, and replay circuit. anytime.
                </AppText>
                <View style={styles.ctaStack}>
                  <Button label="Sign up & continue →" onPress={goToAuth} />
                  <Button
                    label="I already have an account"
                    variant="ghost"
                    onPress={goToAuth}
                  />
                </View>
              </Surface>
            ) : (
              <Surface tone="surface" style={[styles.saveCard, dashboardColumnStyle]}>
                <AppText variant="cardHeading">
                  Complete Stage 1 to unlock the path
                </AppText>
                <AppText variant="supporting" tone="secondary">
                  Complete the circuit puzzle to earn your first star and
                  open Stage 2.
                </AppText>
                <View style={styles.ctaStack}>
                  <Button label="Try Stage 1 again →" onPress={replayStage1} />
                  <Button
                    label="I already have an account"
                    variant="ghost"
                    onPress={goToAuth}
                  />
                </View>
              </Surface>
            )}
          </View>
        </ScrollView>
      </View>

      <StagePreviewSheet
        stage={selectedStage}
        isGuest
        onClose={() => setSelectedStage(null)}
        onStartExercise={goToAuth}
        onUnlockPro={goToAuth}
        onGuestAuth={goToAuth}
        onReplayGuestStage1={replayStage1}
      />

      <GuestSaveSheet
        visible={showSavePrompt && stage1UnlockedNext}
        xpEarned={result.provisionalXp}
        accuracyPct={result.normalizedScore}
        skipped={stage1Skipped}
        onContinue={goToAuth}
        onDismiss={() => setShowSavePrompt(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.map.headerBg,
  },
  scrollHost: {
    flex: 1,
    backgroundColor: colors.map.sky,
  },
  scrollContent: {
    paddingBottom: spacing['3xl'],
  },
  saveCardWrap: {
    paddingTop: spacing.base,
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
