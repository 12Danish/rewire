import React, { useEffect, useRef, useState } from 'react';
import { Href, useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, Flame, Home, SkipForward, X } from 'lucide-react-native';

import { CompleteStageResponse } from '@/api/client';
import { AppText, Button, ProgressBar, Surface } from '@/components';
import { EXERCISE_CATALOG } from '@/exercises/catalog';
import { formatStarLabel, getStars } from '@/features/journey/stageMeta';
import {
  CircuitCompletionResult,
  CircuitGameScreen,
} from '@/games/circuit';
import {
  EchoCompletionResult,
  EchoGameScreen,
  toEchoSubmissionPayload,
} from '@/games/echo';
import {
  formatElapsedClock,
  StageCompletionContract,
} from '@/games/core';
import { StageCompletionCelebration } from '@/games/shared/components';
import { NoodleBadge } from '@/illustrations';
import { triggerSuccessHaptic } from '@/lib/haptics';
import { soundController } from '@/lib/soundController';
import { useProgressStore } from '@/store/progressStore';
import { colors, layout, radius, spacing } from '@/theme';

const PILLAR_COLOR_MAP = {
  focus: colors.brand.cobalt,
  logic: colors.brand.mustard,
  synthesis: colors.brand.vermilion,
};

export default function ExercisePlayerScreen() {
  const router = useRouter();
  const { stageId } = useLocalSearchParams<{ stageId: string }>();
  const stageNumber = Number(stageId) || 1;

  const exerciseSet = EXERCISE_CATALOG[stageNumber] ?? EXERCISE_CATALOG[3];
  const timeline = useProgressStore((s) => s.timeline);
  const completeStage = useProgressStore((s) => s.completeStage);
  const skipStage = useProgressStore((s) => s.skipStage);
  const ackAchievements = useProgressStore((s) => s.ackAchievements);
  const loading = useProgressStore((s) => s.loading);
  const error = useProgressStore((s) => s.error);

  const [roundIdx, setRoundIdx] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [retryKey, setRetryKey] = useState(0);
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

  const rounds = exerciseSet.rounds;
  const currentRound = rounds[roundIdx];
  const isCorrect = checked && selectedId === currentRound.correctOptionId;
  const isLastRound = roundIdx === rounds.length - 1;
  const pillarColor = PILLAR_COLOR_MAP[exerciseSet.pillar];

  const handleCheck = () => {
    if (!selectedId || checked) return;
    const right = selectedId === currentRound.correctOptionId;
    setChecked(true);
    if (right) {
      setCorrectCount((c) => c + 1);
      setCombo((s) => s + 1);
    } else {
      setCombo(0);
    }
  };

  const handleNext = async () => {
    if (!isLastRound) {
      setRoundIdx((i) => i + 1);
      setSelectedId(null);
      setChecked(false);
      return;
    }

    const finalScore = Math.round((correctCount / rounds.length) * 100);
    try {
      const completion = await completeStage(stageNumber, finalScore);
      if (getStars(completion.score) > 0) {
        soundController.play('exercise_complete');
        void triggerSuccessHaptic();
      }
      setResult(completion);
    } catch {
      // error stored in progressStore
    }
  };

  const handleRetryStage = () => {
    setRoundIdx(0);
    setSelectedId(null);
    setChecked(false);
    setCorrectCount(0);
    setCombo(0);
    setCircuitSummary(null);
    setEchoSummary(null);
    setResult(null);
    setRetryKey((k) => k + 1);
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
      // Offline / tunnel-drop fallback: keep locally saved pending sync & show provisional result
      const earnedStars = echoRes.outcome.earnedStars;
      const provisionalXp =
        earnedStars > 0
          ? Math.max(
              40,
              Math.round(180 * (0.5 + 0.5 * (echoRes.outcome.normalizedScore / 100)))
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
        should_show_paywall: false,
      });
    }
  };

  const handleSkipStage = async () => {
    try {
      await skipStage(stageNumber);
      router.replace('/(main)/home');
    } catch {
      // error stored in progressStore
    }
  };

  const handleCircuitComplete = async (circuitRes: CircuitCompletionResult) => {
    setCircuitSummary({
      sessionId: circuitRes.sessionId,
      moveCount: circuitRes.moveCount,
      elapsedMs: circuitRes.elapsedMs,
    });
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
      // error stored in progressStore
    }
  };

  if (result) {
    const earnedStars = result.earned_stars ?? getStars(result.score);
    const passed = earnedStars > 0;
    const isCircuit = stageNumber === 1;
    const isEcho = stageNumber === 2;

    const headline = isCircuit
      ? 'You made the connection.'
      : isEcho
        ? passed
          ? 'You brought the memory to life.'
          : 'Every memory starts somewhere.'
        : earnedStars === 3
          ? 'Mind sharpened!'
          : earnedStars === 2
            ? 'Solid focus!'
            : earnedStars === 1
              ? 'Stage cleared!'
              : 'No stars earned yet.';

    const subtitle = isCircuit
      ? 'Every move counted on circuit.'
      : isEcho
        ? passed
          ? 'Every thought leaves a trace.'
          : 'Give it another go.'
        : passed
          ? `${exerciseSet.title} • ${formatStarLabel(earnedStars)} (${correctCount}/${rounds.length} sharp calls)`
          : `You got 0/${rounds.length} right on ${exerciseSet.title}. Earn at least 1 star to unlock the next stage.`;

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
          : [
              { label: 'Sharp calls', value: `${correctCount}/${rounds.length}` },
              { label: 'Rating', value: `${earnedStars}/3` },
            ];

    const nextStageNum = stageNumber + 1;
    const nextStageNode = timeline?.stages.find(
      (s) => s.stage_number === nextStageNum
    );
    const canAdvanceDirectly =
      passed &&
      Boolean(nextStageNode) &&
      nextStageNode?.status !== 'locked' &&
      nextStageNode?.status !== 'pro_locked';

    const contract: StageCompletionContract = {
      sessionId:
        circuitSummary?.sessionId ??
        echoSummary?.sessionId ??
        `stage-${stageNumber}-${retryKey}`,
      stageNumber,
      stageLabel: `STAGE ${String(stageNumber).padStart(2, '0')}`,
      stageDisplayName: isCircuit
        ? 'circuit.'
        : isEcho
          ? 'echo.'
          : exerciseSet.title,
      gameType: isCircuit ? 'circuit' : isEcho ? 'echo' : 'first_principles',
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
      shouldShowPaywall: result.should_show_paywall,
      mentalPowerGainPct: result.mental_power_gain_pct,
      nextStageAvailable: canAdvanceDirectly,
    };

    const handleContinue = () => {
      if (canAdvanceDirectly) {
        router.replace(`/exercise/${nextStageNum}` as Href);
        return;
      }
      if (passed && nextStageNode?.status === 'pro_locked') {
        router.replace('/paywall');
        return;
      }
      router.replace('/(main)/home');
    };

    return (
      <StageCompletionCelebration
        contract={contract}
        primaryLabel={canAdvanceDirectly ? 'Continue \u2192' : 'Back to my path'}
        secondaryLabel="Return to map"
        onContinue={handleContinue}
        onReturnToMap={() => router.replace('/(main)/home')}
        onRetry={!passed ? handleRetryStage : undefined}
        onUpgradePro={
          passed && result.should_show_paywall
            ? () => router.replace('/paywall')
            : undefined
        }
      />
    );
  }

  if (stageNumber === 1) {
    return (
      <CircuitGameScreen
        key={`stage1-${retryKey}`}
        onExit={() => router.replace('/(main)/home')}
        onSkip={handleSkipStage}
        onComplete={handleCircuitComplete}
        submitting={loading}
        error={error}
      />
    );
  }

  if (stageNumber === 2) {
    return (
      <EchoGameScreen
        key={`stage2-${retryKey}`}
        challengeIndex={retryKey}
        onExit={() => router.replace('/(main)/home')}
        onSkip={handleSkipStage}
        onComplete={handleEchoComplete}
        submitting={loading}
        error={error}
      />
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Progress Header */}
        <View style={styles.topSection}>
          <View style={styles.topRow}>
            <Pressable
              onPress={() => router.replace('/(main)/home')}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Back to home"
              style={styles.homeIconBtn}
            >
              <Home size={18} color={colors.brand.ink} strokeWidth={2.2} />
            </Pressable>
            <ProgressBar
              progress={(roundIdx + (checked ? 1 : 0.35)) / rounds.length}
              height={8}
              style={styles.flex}
            />
            {combo >= 2 ? (
              <View style={styles.comboChip}>
                <Flame size={14} color={colors.brand.vermilion} strokeWidth={2.4} />
                <AppText variant="label" tone="primary">
                  {combo}x
                </AppText>
              </View>
            ) : (
              <AppText variant="caption" tone="muted">
                {roundIdx + 1}/{rounds.length}
              </AppText>
            )}
            <Pressable
              onPress={handleSkipStage}
              disabled={loading}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Skip stage"
              style={styles.skipChip}
            >
              <SkipForward size={13} color={colors.text.secondary} strokeWidth={2.2} />
              <AppText variant="caption" tone="secondary">
                Skip
              </AppText>
            </Pressable>
          </View>
          <AppText variant="label" style={{ color: pillarColor }}>
            STAGE {stageNumber} · {exerciseSet.pillarLabel}
          </AppText>
        </View>

        {/* Noodle Coach Speech Row (inspired by reference exercise header) */}
        <View style={styles.noodleCoachRow}>
          <NoodleBadge size={62} />
          <View style={styles.speechBubble}>
            <AppText variant="supporting" tone="primary">
              {checked
                ? isCorrect
                  ? 'Sharp catch! That’s independent thinking.'
                  : 'Good try! Spot the pattern below.'
                : currentRound.noodlePrompt}
            </AppText>
          </View>
        </View>

        {/* Scenario Card */}
        <Surface tone="stone" style={styles.scenarioCard}>
          <AppText variant="label" tone="secondary">
            {currentRound.scenarioTitle.toUpperCase()}
          </AppText>
          <AppText variant="body" tone="primary">
            {currentRound.scenarioBody}
          </AppText>
        </Surface>

        {/* Question + Interactive Options */}
        <View style={styles.questionBlock}>
          <AppText variant="exerciseQuestion">{currentRound.question}</AppText>

          <View style={styles.optionsList}>
            {currentRound.options.map((opt) => {
              const isSelected = selectedId === opt.id;
              const isOptionCorrect = opt.id === currentRound.correctOptionId;

              let cardBorder: string = colors.border.default;
              let cardBg: string = colors.background.surface;

              if (checked) {
                if (isOptionCorrect) {
                  cardBorder = colors.feedback.success;
                  cardBg = '#E9F4EE';
                } else if (isSelected && !isOptionCorrect) {
                  cardBorder = colors.feedback.error;
                  cardBg = '#FCECEB';
                }
              } else if (isSelected) {
                cardBorder = colors.brand.cobalt;
                cardBg = colors.interactive.primarySubtle;
              }

              return (
                <Pressable
                  key={opt.id}
                  onPress={() => {
                    if (!checked) setSelectedId(opt.id);
                  }}
                  disabled={checked}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected }}
                  style={[
                    styles.optionCard,
                    { borderColor: cardBorder, backgroundColor: cardBg },
                  ]}
                >
                  <View style={styles.optionTopRow}>
                    <AppText
                      variant="cardHeading"
                      style={styles.flex}
                      tone={
                        checked && isOptionCorrect
                          ? 'success'
                          : checked && isSelected && !isOptionCorrect
                            ? 'error'
                            : isSelected
                              ? 'cobalt'
                              : 'primary'
                      }
                    >
                      {opt.label}
                    </AppText>
                    {checked && isOptionCorrect ? (
                      <Check
                        size={20}
                        color={colors.feedback.success}
                        strokeWidth={2.8}
                      />
                    ) : checked && isSelected && !isOptionCorrect ? (
                      <X
                        size={20}
                        color={colors.feedback.error}
                        strokeWidth={2.8}
                      />
                    ) : null}
                  </View>
                  {opt.sublabel ? (
                    <AppText variant="supporting" tone="secondary">
                      {opt.sublabel}
                    </AppText>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Instant Feedback Banner + Action CTA */}
        <View style={styles.bottomArea}>
          {checked ? (
            <Surface
              tone="surface"
              style={[
                styles.feedbackBanner,
                {
                  borderColor: isCorrect
                    ? colors.feedback.success
                    : colors.feedback.error,
                },
              ]}
            >
              <AppText
                variant="label"
                tone={isCorrect ? 'success' : 'error'}
              >
                {isCorrect ? 'GOOD JOB · SHARP REASONING' : 'NOT QUITE · KEY INSIGHT'}
              </AppText>
              <AppText variant="supporting" tone="primary">
                {currentRound.explanation}
              </AppText>
            </Surface>
          ) : null}

          {error ? (
            <AppText variant="caption" tone="error">
              {error}
            </AppText>
          ) : null}

          {!checked ? (
            <Button
              label="Check answer"
              onPress={handleCheck}
              disabled={!selectedId}
            />
          ) : (
            <Button
              label={isLastRound ? 'Finish stage' : 'Continue'}
              onPress={handleNext}
              loading={loading}
            />
          )}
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
  flex: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: layout.screenPaddingX,
    paddingTop: spacing.base,
    paddingBottom: spacing['2xl'],
    justifyContent: 'space-between',
    gap: spacing.lg,
  },
  topSection: {
    gap: spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  homeIconBtn: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    backgroundColor: colors.background.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    backgroundColor: colors.background.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  comboChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.brand.mustard,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  completePill: {
    backgroundColor: colors.feedback.success,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  retryPill: {
    backgroundColor: colors.feedback.error,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  noodleCoachRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  speechBubble: {
    flex: 1,
    backgroundColor: colors.background.surface,
    borderWidth: 1.5,
    borderColor: colors.border.default,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
  },
  scenarioCard: {
    gap: spacing.xs,
  },
  questionBlock: {
    gap: spacing.md,
  },
  optionsList: {
    gap: spacing.md,
  },
  optionCard: {
    borderWidth: 1.5,
    borderRadius: radius.lg,
    padding: spacing.base,
    gap: spacing.xs,
  },
  optionTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  bottomArea: {
    gap: spacing.md,
    paddingTop: spacing.xs,
  },
  feedbackBanner: {
    borderWidth: 1.5,
    gap: spacing.xs,
  },
  victoryBody: {
    gap: spacing.base,
  },
  victoryHero: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: 0,
  },
  heroNoodleImg: {
    width: 176,
    height: 176,
  },
  victoryHeadlineWrap: {
    gap: spacing.xs,
    alignItems: 'center',
  },
  centeredText: {
    textAlign: 'center',
  },
  resultCard: {
    marginTop: spacing.xs,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  resultStat: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  divider: {
    width: 1,
    height: 44,
    backgroundColor: colors.border.default,
  },
  skillsTrainedCard: {
    gap: spacing.md,
  },
  skillsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  skillsList: {
    gap: spacing.sm,
  },
  skillItem: {
    gap: 4,
  },
  skillItemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  skillName: {
    fontWeight: '700',
    color: colors.text.primary,
  },
  skillBarTrack: {
    height: 6,
    borderRadius: radius.full,
    backgroundColor: colors.background.secondary,
    overflow: 'hidden',
  },
  skillBarFill: {
    height: 6,
    borderRadius: radius.full,
    backgroundColor: colors.brand.cobalt,
  },
  replayBanner: {
    padding: spacing.base,
  },
  unlockCard: {
    gap: spacing.sm,
    borderColor: colors.brand.cobalt,
  },
  unlockHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  unlockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  unlockCopy: {
    flex: 1,
    gap: 2,
  },
  paywallTeaser: {
    gap: spacing.xs,
  },
  victoryFooter: {
    gap: spacing.sm,
  },
});
