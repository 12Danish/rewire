import React, { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, Flame, X } from 'lucide-react-native';

import { CompleteStageResponse } from '@/api/client';
import { AppText, Button, ProgressBar, StarRewardBurst, Surface, Wordmark } from '@/components';
import { EXERCISE_CATALOG } from '@/exercises/catalog';
import { SignalGame } from '@/features/games/signal/SignalGame';
import { GuestSignalResult } from '@/features/games/signal/types';
import { formatStarLabel, getStars } from '@/features/journey/stageMeta';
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

  const exerciseSet = EXERCISE_CATALOG[stageNumber] ?? EXERCISE_CATALOG[1];
  const completeStage = useProgressStore((s) => s.completeStage);
  const loading = useProgressStore((s) => s.loading);
  const error = useProgressStore((s) => s.error);

  const [roundIdx, setRoundIdx] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [retryKey, setRetryKey] = useState(0);
  const [signalSummary, setSignalSummary] = useState<{
    correct: number;
    total: number;
  } | null>(null);
  const [result, setResult] = useState<CompleteStageResponse | null>(null);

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
    setSignalSummary(null);
    setResult(null);
    setRetryKey((k) => k + 1);
  };

  const handleSignalComplete = async (signalRes: GuestSignalResult) => {
    setSignalSummary({
      correct: signalRes.roundsCorrect,
      total: signalRes.roundsTotal,
    });
    try {
      const completion = await completeStage(1, signalRes.accuracyPct);
      if (getStars(signalRes.accuracyPct) > 0) {
        soundController.play('exercise_complete');
        void triggerSuccessHaptic();
      }
      setResult(completion);
    } catch {
      // error stored in progressStore
    }
  };

  if (result) {
    const shownCorrect = signalSummary ? signalSummary.correct : correctCount;
    const shownTotal = signalSummary ? signalSummary.total : rounds.length;
    const earnedStars = getStars(result.score);
    const passed = earnedStars > 0;

    return (
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.topRow}>
            <Wordmark size="standard" />
            <View style={passed ? styles.completePill : styles.retryPill}>
              <AppText variant="label" tone="inverse">
                {passed ? `STAGE ${stageNumber} COMPLETE` : 'TRY AGAIN'}
              </AppText>
            </View>
          </View>

          <View style={styles.victoryBody}>
            <View style={styles.victoryHero}>
              <NoodleBadge size={96} />
              <StarRewardBurst stars={earnedStars} size={42} animate={passed} />
            </View>
            <AppText variant="pageHeading">
              {passed ? 'Independent thinking, unlocked.' : 'No stars earned yet.'}
            </AppText>
            <AppText variant="body" tone="secondary">
              {passed
                ? `You earned ${formatStarLabel(earnedStars)} on ${exerciseSet.title} (${shownCorrect}/${shownTotal} sharp calls).`
                : `You got 0/${shownTotal} right on ${exerciseSet.title}. Earn at least 1 star to complete this stage and unlock the next one.`}
            </AppText>

            <Surface tone="surface" style={styles.resultCard}>
              <View style={styles.resultRow}>
                <View style={styles.resultStat}>
                  <AppText
                    variant="stat"
                    tone={passed ? 'cobalt' : 'muted'}
                  >
                    +{result.points_earned}
                  </AppText>
                  <AppText variant="caption" tone="muted">
                    Clarity XP
                  </AppText>
                </View>
                <View style={styles.divider} />
                <View style={styles.resultStat}>
                  <AppText
                    variant="stat"
                    tone={passed ? 'success' : 'error'}
                  >
                    {earnedStars}/3
                  </AppText>
                  <AppText variant="caption" tone="muted">
                    Stars earned
                  </AppText>
                </View>
              </View>
            </Surface>

            {passed && result.should_show_paywall ? (
              <Surface tone="stone" style={styles.paywallTeaser}>
                <AppText variant="label" tone="cobalt">
                  3 STAGES COMPLETED
                </AppText>
                <AppText variant="cardHeading">
                  You’re already +{result.mental_power_gain_pct}% sharper. Don’t
                  stop now.
                </AppText>
                <AppText variant="supporting" tone="secondary">
                  2 free workouts a week only maintains. Unlock daily rewiring
                  and Stages 4+ forever for a one-time $29.
                </AppText>
              </Surface>
            ) : null}
          </View>

          <View style={styles.victoryFooter}>
            {!passed ? (
              <>
                <Button
                  label={`Try Stage ${stageNumber} again`}
                  onPress={handleRetryStage}
                />
                <Button
                  label="Back to my path"
                  variant="ghost"
                  onPress={() => router.replace('/(main)/home')}
                />
              </>
            ) : result.should_show_paywall ? (
              <>
                <Button
                  label="Unlock Lifetime Pro ($29)"
                  onPress={() => router.replace('/paywall')}
                />
                <Button
                  label="Back to my path"
                  variant="ghost"
                  onPress={() => router.replace('/(main)/home')}
                />
              </>
            ) : (
              <Button
                label="Back to my path"
                onPress={() => router.replace('/(main)/home')}
              />
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (stageNumber === 1) {
    return (
      <SignalGame
        key={`stage1-${retryKey}`}
        mode="stage"
        onExit={() => router.back()}
        onComplete={handleSignalComplete}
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
              onPress={() => router.back()}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Exit workout"
            >
              <X size={22} color={colors.text.secondary} strokeWidth={2.2} />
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
    gap: spacing.md,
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
    gap: spacing.base,
    paddingVertical: spacing.xs,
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
  paywallTeaser: {
    gap: spacing.xs,
  },
  victoryFooter: {
    gap: spacing.sm,
  },
});
