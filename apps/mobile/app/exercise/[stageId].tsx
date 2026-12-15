import React, { useEffect, useRef, useState } from 'react';
import { Href, Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CompleteStageResponse } from '@/api/client';
import {
  AppText,
  Button,
  LoadingOverlay,
  Surface,
  Wordmark,
} from '@/components';
import { getStars } from '@/features/journey/stageMeta';
import {
  CircuitCompletionResult,
  CircuitGameScreen,
} from '@/games/circuit';
import {
  formatElapsedClock,
  StageCompletionContract,
} from '@/games/core';
import {
  EchoCompletionResult,
  EchoGameScreen,
  toEchoSubmissionPayload,
} from '@/games/echo';
import { StageCompletionCelebration } from '@/games/shared/components';
import { useAuthStore } from '@/store/authStore';
import { useProgressStore } from '@/store/progressStore';
import { colors, radius, spacing, useResponsiveLayout } from '@/theme';

const CONFIDENT_NOODLE_IMG = require('../../assets/images/confident-noodle.png');

export default function ExercisePlayerScreen() {
  const router = useRouter();
  const { stageId } = useLocalSearchParams<{ stageId: string }>();
  const stageNumber = Number(stageId) || 1;

  const user = useAuthStore((s) => s.user);
  const timeline = useProgressStore((s) => s.timeline);
  const completeStage = useProgressStore((s) => s.completeStage);
  const skipStage = useProgressStore((s) => s.skipStage);
  const ackAchievements = useProgressStore((s) => s.ackAchievements);
  const loading = useProgressStore((s) => s.loading);
  const error = useProgressStore((s) => s.error);

  const { isCompactPhone, isTablet, screenPaddingX, formColumnStyle } =
    useResponsiveLayout();
  const isPro = Boolean(user?.is_lifetime_pro || timeline?.is_lifetime_pro);

  const [retryKey, setRetryKey] = useState(0);
  const [skipping, setSkipping] = useState(false);
  const [saving, setSaving] = useState(false);
  const [unsavedCircuit, setUnsavedCircuit] =
    useState<CircuitCompletionResult | null>(null);
  const [circuitSummary, setCircuitSummary] = useState<{
    sessionId: string;
    moveCount: number;
    elapsedMs: number;
  } | null>(null);
  const [echoSummary, setEchoSummary] = useState<{
    sessionId: string;
    successfulRounds: number;
    totalRounds: number;
    longestSequence: number;
    recallAccuracyPct: number;
    isProvisional: boolean;
  } | null>(null);
  const [result, setResult] = useState<CompleteStageResponse | null>(null);
  const ackedRunRef = useRef<string | null>(null);

  useEffect(() => {
    const unlocked = result?.newly_unlocked_achievements ?? [];
    if (!result || unlocked.length === 0) return;
    const runKey = `${result.stage_number}:${unlocked.map((a) => a.id).join(',')}`;
    if (ackedRunRef.current === runKey) return;
    ackedRunRef.current = runKey;
    void ackAchievements(unlocked.map((a) => a.id));
  }, [result, ackAchievements]);

  const handleRetryStage = () => {
    setCircuitSummary(null);
    setEchoSummary(null);
    setResult(null);
    setRetryKey((k) => k + 1);
  };

  const handleSkipStage = async () => {
    if (skipping) return;
    setSkipping(true);
    try {
      await skipStage(stageNumber);
    } catch {
      // Optimistic timeline update already marks the stage skipped; still return to map cleanly
    } finally {
      setSkipping(false);
    }
    router.replace('/(main)/home');
  };

  const handleCircuitComplete = async (circuitRes: CircuitCompletionResult) => {
    setCircuitSummary({
      sessionId: circuitRes.sessionId,
      moveCount: circuitRes.moveCount,
      elapsedMs: circuitRes.elapsedMs,
    });
    setUnsavedCircuit(null);
    setSaving(true);
    try {
      const completion = await completeStage(
        1,
        circuitRes.outcome.normalizedScore,
        {
          idempotencyKey: circuitRes.sessionId,
          circuit: {
            puzzle_id: circuitRes.puzzleId,
            puzzle_version: circuitRes.puzzleVersion,
            moves: circuitRes.moves,
            elapsed_ms: Math.max(500, circuitRes.elapsedMs),
          },
        }
      );
      setResult(completion);
    } catch {
      // error stored in progressStore; offer a retry instead of a frozen board
      setUnsavedCircuit(circuitRes);
    } finally {
      setSaving(false);
    }
  };

  const handleEchoComplete = async (echoRes: EchoCompletionResult) => {
    setEchoSummary({
      sessionId: echoRes.sessionId,
      successfulRounds: echoRes.outcome.successfulRounds,
      totalRounds: echoRes.outcome.totalRounds,
      longestSequence: echoRes.outcome.longestSequence,
      recallAccuracyPct: echoRes.outcome.recallAccuracyPct,
      isProvisional: false,
    });
    setSaving(true);
    try {
      const completion = await completeStage(
        2,
        echoRes.outcome.normalizedScore,
        {
          idempotencyKey: echoRes.sessionId,
          echo: toEchoSubmissionPayload(echoRes),
        }
      );
      setResult(completion);
    } catch {
      const earnedStars = echoRes.outcome.earnedStars;
      const provisionalXp =
        earnedStars > 0
          ? Math.max(
              40,
              Math.round(
                180 * (0.5 + 0.5 * (echoRes.outcome.normalizedScore / 100))
              )
            )
          : 0;
      setEchoSummary({
        sessionId: echoRes.sessionId,
        successfulRounds: echoRes.outcome.successfulRounds,
        totalRounds: echoRes.outcome.totalRounds,
        longestSequence: echoRes.outcome.longestSequence,
        recallAccuracyPct: echoRes.outcome.recallAccuracyPct,
        isProvisional: earnedStars > 0,
      });
      setResult({
        stage_number: 2,
        score: echoRes.outcome.normalizedScore,
        earned_stars: earnedStars,
        max_stars: 3,
        points_earned: provisionalXp,
        cognitive_points_earned: 0,
        skill_contributions: [],
        is_replay_without_gain: false,
        newly_unlocked_achievements: [],
        total_clarity_points: (timeline?.clarity_points ?? 0) + provisionalXp,
        streak_days: timeline?.streak_days ?? 0,
        clarity_score: timeline?.clarity_score ?? 42,
        mental_power_gain_pct: timeline?.mental_power_gain_pct ?? 8,
        should_show_paywall: !isPro,
      });
    } finally {
      setSaving(false);
    }
  };

  // Stages 3+ are Lifetime Pro stages:
  // - Before Pro purchase -> redirect to Paywall
  // - After Pro purchase -> show the 8x demo screen with Confident Noodle
  if (stageNumber >= 3) {
    if (!isPro) {
      return <Redirect href="/paywall" />;
    }

    const teaserNoodleSize = isTablet ? 260 : isCompactPhone ? 170 : 210;

    return (
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={[
            styles.teaserScroll,
            { paddingHorizontal: screenPaddingX },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.teaserContainer, formColumnStyle]}>
            <View style={styles.teaserHeader}>
              <Wordmark size="standard" />
              <View style={styles.proPill}>
                <AppText variant="label" tone="inverse">
                  LIFETIME PRO
                </AppText>
              </View>
            </View>

            <View style={styles.teaserBody}>
              <Image
                source={CONFIDENT_NOODLE_IMG}
                style={{ width: teaserNoodleSize, height: teaserNoodleSize }}
                resizeMode="contain"
                accessibilityLabel="Confident Noodle mascot"
              />

              <Surface tone="surface" style={styles.teaserCard}>
                <AppText variant="label" tone="cobalt" style={styles.centerText}>
                  STAGE 0{stageNumber} · UNLOCKED
                </AppText>
                <AppText variant="sectionHeading" style={styles.centerText}>
                  We promise to build this when we get hired at 8x, so let's wait
                  until then.
                </AppText>
                <AppText variant="body" tone="secondary" style={styles.centerText}>
                  Hope you liked the demo!
                </AppText>
              </Surface>
            </View>

            <View style={styles.teaserFooter}>
              <Button
                label="Back to map"
                onPress={() => router.replace('/(main)/home')}
              />
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (result) {
    const earnedStars = result.earned_stars ?? getStars(result.score);
    const passed = earnedStars > 0;
    const isCircuit = stageNumber === 1;
    const isEcho = stageNumber === 2;

    const headline = isCircuit
      ? 'You made the connection.'
      : passed
        ? 'You brought the memory to life.'
        : 'Every memory starts somewhere.';

    const subtitle = isCircuit
      ? 'Every move counted on circuit.'
      : passed
        ? 'Every thought leaves a trace.'
        : 'Give it another go.';

    const metrics =
      isCircuit && circuitSummary
        ? [
            { label: 'Moves', value: String(circuitSummary.moveCount) },
            { label: 'Time', value: formatElapsedClock(circuitSummary.elapsedMs) },
            { label: 'Rating', value: `${earnedStars}/3` },
          ]
        : isEcho && echoSummary
          ? [
              {
                label: 'Echoes restored',
                value: `${echoSummary.successfulRounds}/${echoSummary.totalRounds}`,
              },
              {
                label: 'Longest path',
                value:
                  echoSummary.longestSequence > 0
                    ? `${echoSummary.longestSequence} nodes`
                    : '0 nodes',
              },
              {
                label: 'Recall accuracy',
                value: `${echoSummary.recallAccuracyPct}%`,
              },
            ]
          : [];

    const nextStageNum = stageNumber + 1;
    const nextStageNode = timeline?.stages.find(
      (s) => s.stage_number === nextStageNum
    );
    const canAdvanceDirectly =
      passed &&
      (nextStageNum === 2 || (isPro && nextStageNum >= 3)) &&
      nextStageNode?.status !== 'pro_locked';

    const shouldPromptPaywall =
      passed && !isPro && (result.should_show_paywall || stageNumber === 2);

    const contract: StageCompletionContract = {
      sessionId:
        circuitSummary?.sessionId ??
        echoSummary?.sessionId ??
        `stage-${stageNumber}-${retryKey}`,
      stageNumber,
      stageLabel: `STAGE ${String(stageNumber).padStart(2, '0')}`,
      stageDisplayName: isCircuit ? 'circuit.' : 'echo.',
      gameType: isCircuit ? 'circuit' : 'echo',
      earnedStars,
      maxStars: result.max_stars || 3,
      earnedXp: result.points_earned,
      cognitivePointsEarned: result.cognitive_points_earned,
      headline,
      subtitle,
      metrics,
      skillContributions: result.skill_contributions ?? [],
      isReplayWithoutGain: result.is_replay_without_gain,
      newlyUnlockedAchievements: result.newly_unlocked_achievements ?? [],
      isProvisional: echoSummary?.isProvisional ?? false,
      shouldShowPaywall: shouldPromptPaywall,
      mentalPowerGainPct: result.mental_power_gain_pct,
      nextStageAvailable: canAdvanceDirectly,
    };

    const handleContinue = () => {
      if (shouldPromptPaywall) {
        router.replace('/paywall');
        return;
      }
      if (canAdvanceDirectly) {
        router.replace(`/exercise/${nextStageNum}` as Href);
        return;
      }
      router.replace('/(main)/home');
    };

    return (
      <StageCompletionCelebration
        contract={contract}
        primaryLabel={canAdvanceDirectly ? 'Continue →' : 'Back to my path'}
        secondaryLabel="Return to map"
        onContinue={handleContinue}
        onReturnToMap={() => router.replace('/(main)/home')}
        onRetry={!passed ? handleRetryStage : undefined}
        onUpgradePro={
          shouldPromptPaywall ? () => router.replace('/paywall') : undefined
        }
      />
    );
  }

  return (
    <View style={styles.safeArea}>
      {stageNumber === 1 ? (
        <CircuitGameScreen
          key={`stage1-${retryKey}`}
          onExit={() => router.replace('/(main)/home')}
          onSkip={handleSkipStage}
          onComplete={handleCircuitComplete}
          submitting={loading || skipping}
          error={unsavedCircuit ? null : error}
        />
      ) : (
        <EchoGameScreen
          key={`stage2-${retryKey}`}
          challengeIndex={retryKey}
          onExit={() => router.replace('/(main)/home')}
          onSkip={handleSkipStage}
          onComplete={handleEchoComplete}
          submitting={loading || skipping}
          error={error}
        />
      )}

      {saving || skipping ? (
        <LoadingOverlay
          label={skipping ? 'Skipping this stage...' : 'Getting your results...'}
        />
      ) : unsavedCircuit ? (
        <View style={styles.retryOverlay}>
          <Surface tone="surface" style={styles.retryCard}>
            <AppText variant="cardHeading">
              We couldn’t save your result
            </AppText>
            <AppText variant="supporting" tone="secondary">
              {error ?? 'Check your internet and try again.'}
            </AppText>
            <Button
              label="Try again"
              onPress={() => void handleCircuitComplete(unsavedCircuit)}
            />
            <Button
              label="Back to my path"
              variant="secondary"
              onPress={() => router.replace('/(main)/home')}
            />
          </Surface>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  retryOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    backgroundColor: 'rgba(245, 240, 230, 0.94)',
  },
  retryCard: {
    width: '100%',
    maxWidth: 400,
    gap: spacing.md,
  },
  teaserScroll: {
    flexGrow: 1,
    paddingTop: spacing.base,
    paddingBottom: spacing.xl,
  },
  teaserContainer: {
    flexGrow: 1,
    justifyContent: 'space-between',
    gap: spacing.lg,
  },
  teaserHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  proPill: {
    backgroundColor: colors.brand.cobalt,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  teaserBody: {
    alignItems: 'center',
    gap: spacing.lg,
  },
  teaserCard: {
    width: '100%',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1.5,
    borderColor: colors.brand.ink,
  },
  centerText: {
    textAlign: 'center',
  },
  teaserFooter: {
    paddingTop: spacing.sm,
  },
});
