import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Circle,
  Square,
  Triangle,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react-native';

import { AppText, ProgressBar, Wordmark } from '@/components';
import { triggerLightHaptic, triggerSelectionHaptic } from '@/lib/haptics';
import { soundController } from '@/lib/soundController';
import { useOnboardingStore } from '@/store/onboardingStore';
import { colors, layout, radius, spacing } from '@/theme';
import { SignalColorBlindToggle } from './SignalColorBlindToggle';
import { generateSignalRounds } from './signalGenerator';
import {
  GuestSignalResult,
  SIGNAL_COLOR_LIST,
  SIGNAL_COLOR_META,
  SIGNAL_DIRECTION_LIST,
  SIGNAL_DIRECTION_META,
  SIGNAL_ROUNDS_TOTAL,
  SignalAnswerId,
  SignalColorId,
  SignalDirectionId,
  SignalMode,
  SignalRound,
  computeSignalXp,
  generateUuidV4,
} from './types';

interface SignalGameProps {
  mode: 'guest' | 'stage';
  onComplete: (result: GuestSignalResult) => void | Promise<void>;
  onExit?: () => void;
  submitting?: boolean;
  error?: string | null;
}

interface RoundFeedback {
  selectedId: SignalAnswerId;
  correct: boolean;
  correctionText: string;
}

function ColorShapeIcon({
  colorId,
  colorHex,
  size = 18,
}: {
  colorId: SignalColorId;
  colorHex: string;
  size?: number;
}) {
  if (colorId === 'red') {
    return <Circle size={size} color={colorHex} fill={colorHex} strokeWidth={2} />;
  }
  if (colorId === 'blue') {
    return <Square size={size} color={colorHex} fill={colorHex} strokeWidth={2} />;
  }
  return <Triangle size={size} color={colorHex} fill={colorHex} strokeWidth={2} />;
}

function DirectionArrowIcon({
  directionId,
  colorHex,
  size = 24,
  strokeWidth = 2.6,
}: {
  directionId: SignalDirectionId;
  colorHex: string;
  size?: number;
  strokeWidth?: number;
}) {
  if (directionId === 'left') {
    return <ArrowLeft size={size} color={colorHex} strokeWidth={strokeWidth} />;
  }
  if (directionId === 'up') {
    return <ArrowUp size={size} color={colorHex} strokeWidth={strokeWidth} />;
  }
  return <ArrowRight size={size} color={colorHex} strokeWidth={strokeWidth} />;
}

export function SignalGame({
  mode,
  onComplete,
  onExit,
  submitting = false,
  error = null,
}: SignalGameProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const soundMuted = useOnboardingStore((s) => s.soundMuted);
  const toggleSoundMuted = useOnboardingStore((s) => s.toggleSoundMuted);

  const [signalMode, setSignalMode] = useState<SignalMode>('color');
  const [rounds, setRounds] = useState<SignalRound[]>(() =>
    generateSignalRounds('color', SIGNAL_ROUNDS_TOTAL)
  );
  const [roundIdx, setRoundIdx] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [feedback, setFeedback] = useState<RoundFeedback | null>(null);

  const startedAtRef = useRef<number>(Date.now());
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const completedRef = useRef(false);

  const cardScale = useSharedValue(1);
  const cardOpacity = useSharedValue(1);

  useEffect(() => {
    void soundController.preloadAll();
    soundController.setMuted(soundMuted);

    return () => {
      if (advanceTimerRef.current) {
        clearTimeout(advanceTimerRef.current);
      }
    };
  }, [soundMuted]);

  useEffect(() => {
    if (reducedMotion) {
      cardScale.value = 1;
      cardOpacity.value = 1;
      return;
    }

    cardScale.value = 0.94;
    cardOpacity.value = 0.65;
    cardScale.value = withSpring(1, { damping: 16, stiffness: 260, mass: 0.7 });
    cardOpacity.value = withTiming(1, { duration: 150 });
  }, [roundIdx, signalMode, reducedMotion, cardScale, cardOpacity]);

  const cardAnimatedStyle = useAnimatedStyle(() => ({
    opacity: cardOpacity.value,
    transform: [{ scale: cardScale.value }],
  }));

  const currentRound = rounds[roundIdx];

  const handleToggleSound = useCallback(async () => {
    const nextMuted = await toggleSoundMuted();
    soundController.setMuted(nextMuted);
    void triggerSelectionHaptic(reducedMotion);
  }, [toggleSoundMuted, reducedMotion]);

  const handleModeSwitch = useCallback(
    (nextMode: SignalMode) => {
      if (feedback || completedRef.current || submitting) return;
      if (advanceTimerRef.current) {
        clearTimeout(advanceTimerRef.current);
      }
      soundController.play('button_tap');
      void triggerSelectionHaptic(reducedMotion);
      setSignalMode(nextMode);
      setRounds(generateSignalRounds(nextMode, SIGNAL_ROUNDS_TOTAL));
      setRoundIdx(0);
      setCorrectCount(0);
      setFeedback(null);
      startedAtRef.current = Date.now();
    },
    [feedback, submitting, reducedMotion]
  );

  const buildCorrectionMessage = useCallback((round: SignalRound): string => {
    if (round.mode === 'symbol' && round.stimulusDirectionId) {
      const label = SIGNAL_DIRECTION_META[round.stimulusDirectionId].label;
      return `Arrow pointed ${label}`;
    }
    if (round.stimulusColorId) {
      const label = SIGNAL_COLOR_META[round.stimulusColorId].label;
      return `Ink was ${label}`;
    }
    return 'Check the true signal';
  }, []);

  const handleAnswerPress = useCallback(
    (selectedId: SignalAnswerId) => {
      if (!currentRound || feedback || completedRef.current || submitting) return;

      const isRight = selectedId === currentRound.correctAnswerId;
      const nextCorrectCount = correctCount + (isRight ? 1 : 0);

      soundController.play('button_tap');
      if (isRight) {
        void triggerSelectionHaptic(reducedMotion);
      } else {
        void triggerLightHaptic(reducedMotion);
        if (!reducedMotion) {
          cardScale.value = withSequence(
            withTiming(0.97, { duration: 60 }),
            withSpring(1, { damping: 14, stiffness: 280 })
          );
        }
      }

      setCorrectCount(nextCorrectCount);
      setFeedback({
        selectedId,
        correct: isRight,
        correctionText: isRight ? 'Sharp.' : buildCorrectionMessage(currentRound),
      });

      const delayMs = isRight ? 300 : 540;
      advanceTimerRef.current = setTimeout(() => {
        const isLast = roundIdx >= rounds.length - 1;
        if (!isLast) {
          setRoundIdx((prev) => prev + 1);
          setFeedback(null);
          return;
        }

        if (completedRef.current) return;
        completedRef.current = true;

        const durationMs = Math.max(1500, Date.now() - startedAtRef.current);
        const accuracyPct = Math.round(
          (nextCorrectCount / SIGNAL_ROUNDS_TOTAL) * 100
        );
        const result: GuestSignalResult = {
          schemaVersion: 1,
          attemptId: generateUuidV4(),
          exerciseId: 'signal',
          exerciseVersion: 1,
          mode: signalMode,
          roundsTotal: SIGNAL_ROUNDS_TOTAL,
          roundsCorrect: nextCorrectCount,
          accuracyPct,
          durationMs,
          completed: true,
          provisionalXp: computeSignalXp(accuracyPct),
          completedAt: new Date().toISOString(),
        };

        void onComplete(result);
      }, delayMs);
    },
    [
      currentRound,
      feedback,
      submitting,
      correctCount,
      reducedMotion,
      cardScale,
      buildCorrectionMessage,
      roundIdx,
      rounds.length,
      signalMode,
      onComplete,
    ]
  );

  const progressRatio = useMemo(
    () => (roundIdx + (feedback ? 1 : 0.2)) / SIGNAL_ROUNDS_TOTAL,
    [roundIdx, feedback]
  );

  const stimulusInkHex =
    currentRound?.mode === 'color' && currentRound.stimulusColorId
      ? SIGNAL_COLOR_META[currentRound.stimulusColorId].inkHex
      : colors.brand.ink;

  const cardBorderColor = feedback
    ? feedback.correct
      ? colors.feedback.success
      : colors.feedback.error
    : colors.brand.ink;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Top Navigation & Controls */}
        <View style={styles.topSection}>
          <View style={styles.topRow}>
            {mode === 'stage' && onExit ? (
              <Pressable
                onPress={onExit}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel="Exit Signal workout"
                style={styles.iconButton}
              >
                <X size={22} color={colors.text.secondary} strokeWidth={2.2} />
              </Pressable>
            ) : (
              <Wordmark size="standard" />
            )}

            <View style={styles.topControls}>
              <SignalColorBlindToggle
                mode={signalMode}
                onToggle={handleModeSwitch}
                disabled={Boolean(feedback) || submitting}
              />
              <Pressable
                onPress={() => void handleToggleSound()}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={soundMuted ? 'Unmute sound' : 'Mute sound'}
                style={styles.iconButton}
              >
                {soundMuted ? (
                  <VolumeX size={18} color={colors.text.secondary} strokeWidth={2.1} />
                ) : (
                  <Volume2 size={18} color={colors.text.primary} strokeWidth={2.1} />
                )}
              </Pressable>
            </View>
          </View>

          <View style={styles.progressRow}>
            <ProgressBar progress={progressRatio} height={8} style={styles.flex} />
            <AppText variant="caption" tone="muted" style={styles.roundCounter}>
              {roundIdx + 1}/{SIGNAL_ROUNDS_TOTAL}
            </AppText>
          </View>
        </View>

        {/* Minimal Editorial Instruction */}
        <View style={styles.promptHeader}>
          <AppText variant="label" tone="cobalt">
            STAGE 1 · SIGNAL
          </AppText>
          <AppText variant="pageHeading" style={styles.instructionTitle}>
            {signalMode === 'symbol'
              ? 'Tap the arrow direction, not the word.'
              : 'Tap the ink colour, not the word.'}
          </AppText>
        </View>

        {/* Central Bauhaus Stimulus Card */}
        <View style={styles.stimulusZone}>
          <Animated.View
            style={[
              styles.stimulusCard,
              { borderColor: cardBorderColor },
              cardAnimatedStyle,
            ]}
          >
            {currentRound?.mode === 'symbol' && currentRound.stimulusDirectionId ? (
              <View style={styles.symbolStimulusWrap}>
                <View style={styles.symbolBadge}>
                  <DirectionArrowIcon
                    directionId={currentRound.stimulusDirectionId}
                    colorHex={colors.brand.ink}
                    size={54}
                    strokeWidth={2.8}
                  />
                </View>
                <AppText variant="sectionHeading" style={styles.symbolDistractorWord}>
                  {currentRound.wordText}
                </AppText>
              </View>
            ) : (
              <AppText
                variant="heroHeading"
                style={[styles.stimulusWord, { color: stimulusInkHex }]}
                accessibilityLabel={`Word ${currentRound?.wordText ?? ''} in ${
                  currentRound?.stimulusColorId
                    ? SIGNAL_COLOR_META[currentRound.stimulusColorId].label
                    : ''
                } ink`}
              >
                {currentRound?.wordText}
              </AppText>
            )}
          </Animated.View>

          {/* Fixed-height Feedback Strip */}
          <View style={styles.feedbackSlot}>
            {error ? (
              <AppText variant="caption" tone="error">
                {error}
              </AppText>
            ) : submitting ? (
              <View style={styles.feedbackRow}>
                <ActivityIndicator size="small" color={colors.brand.cobalt} />
                <AppText variant="caption" tone="cobalt">
                  Saving your round...
                </AppText>
              </View>
            ) : feedback ? (
              <View style={styles.feedbackRow}>
                {feedback.correct ? (
                  <Check size={16} color={colors.feedback.success} strokeWidth={2.8} />
                ) : (
                  <X size={16} color={colors.feedback.error} strokeWidth={2.8} />
                )}
                <AppText
                  variant="button"
                  tone={feedback.correct ? 'success' : 'error'}
                >
                  {feedback.correctionText}
                </AppText>
              </View>
            ) : (
              <AppText variant="caption" tone="muted">
                {signalMode === 'symbol'
                  ? 'Ignore the printed direction word'
                  : 'Resist autopilot · match the true ink'}
              </AppText>
            )}
          </View>
        </View>

        {/* 3 Large Tactile Bauhaus Answer Buttons */}
        <View style={styles.answersArea}>
          {signalMode === 'symbol'
            ? SIGNAL_DIRECTION_LIST.map((dir) => {
                const isSelected = feedback?.selectedId === dir.id;
                const isCorrectTarget = currentRound?.correctAnswerId === dir.id;

                let btnBg: string = colors.background.surface;
                let btnBorder: string = colors.brand.ink;
                if (feedback) {
                  if (isCorrectTarget) {
                    btnBg = '#E9F4EE';
                    btnBorder = colors.feedback.success;
                  } else if (isSelected && !feedback.correct) {
                    btnBg = '#FCECEB';
                    btnBorder = colors.feedback.error;
                  }
                }

                return (
                  <Pressable
                    key={dir.id}
                    onPress={() => handleAnswerPress(dir.id)}
                    disabled={Boolean(feedback) || submitting}
                    accessibilityRole="button"
                    accessibilityLabel={dir.label}
                    style={({ pressed }) => [
                      styles.answerButton,
                      { backgroundColor: btnBg, borderColor: btnBorder },
                      pressed && !feedback && styles.answerPressed,
                    ]}
                  >
                    <DirectionArrowIcon
                      directionId={dir.id}
                      colorHex={colors.brand.ink}
                      size={22}
                      strokeWidth={2.6}
                    />
                    <AppText variant="cardHeading" tone="primary">
                      {dir.label}
                    </AppText>
                  </Pressable>
                );
              })
            : SIGNAL_COLOR_LIST.map((col) => {
                const isSelected = feedback?.selectedId === col.id;
                const isCorrectTarget = currentRound?.correctAnswerId === col.id;

                let btnBg: string = colors.background.surface;
                let btnBorder: string = colors.brand.ink;
                if (feedback) {
                  if (isCorrectTarget) {
                    btnBg = '#E9F4EE';
                    btnBorder = colors.feedback.success;
                  } else if (isSelected && !feedback.correct) {
                    btnBg = '#FCECEB';
                    btnBorder = colors.feedback.error;
                  }
                }

                return (
                  <Pressable
                    key={col.id}
                    onPress={() => handleAnswerPress(col.id)}
                    disabled={Boolean(feedback) || submitting}
                    accessibilityRole="button"
                    accessibilityLabel={col.label}
                    style={({ pressed }) => [
                      styles.answerButton,
                      { backgroundColor: btnBg, borderColor: btnBorder },
                      pressed && !feedback && styles.answerPressed,
                    ]}
                  >
                    <ColorShapeIcon colorId={col.id} colorHex={col.swatchHex} size={18} />
                    <AppText variant="cardHeading" tone="primary">
                      {col.label}
                    </AppText>
                  </Pressable>
                );
              })}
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
    gap: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  topControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.background.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  roundCounter: {
    fontVariant: ['tabular-nums'],
    minWidth: 28,
    textAlign: 'right',
  },
  promptHeader: {
    gap: spacing.xs,
  },
  instructionTitle: {
    maxWidth: 340,
  },
  stimulusZone: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  stimulusCard: {
    width: '100%',
    minHeight: 190,
    backgroundColor: colors.background.surface,
    borderWidth: 2,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing['2xl'],
    paddingHorizontal: spacing.xl,
  },
  stimulusWord: {
    fontSize: 48,
    lineHeight: 54,
    letterSpacing: -1,
    fontWeight: '700',
    textAlign: 'center',
  },
  symbolStimulusWrap: {
    alignItems: 'center',
    gap: spacing.base,
  },
  symbolBadge: {
    width: 84,
    height: 84,
    borderRadius: radius.full,
    backgroundColor: colors.brand.cream,
    borderWidth: 2,
    borderColor: colors.brand.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  symbolDistractorWord: {
    letterSpacing: 1.5,
    color: colors.text.secondary,
  },
  feedbackSlot: {
    minHeight: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedbackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  answersArea: {
    gap: spacing.md,
  },
  answerButton: {
    minHeight: 64,
    borderRadius: radius.lg,
    borderWidth: 2,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.base,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  answerPressed: {
    backgroundColor: colors.interactive.primarySubtle,
    transform: [{ scale: 0.985 }],
  },
});
