import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Modal,
  Platform,
  Pressable,
  ScaledSize,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HelpCircle, RotateCcw, RotateCw, SkipForward, X } from 'lucide-react-native';

import { AppText, Button, Surface } from '@/components';
import { CircuitPuzzleDefinition } from '@/games/circuit/engine';
import { STAGE_ONE_CIRCUIT_PUZZLE } from '@/games/circuit/puzzles/stageOnePuzzle';
import { GameHeader, GameHUD } from '@/games/shared/components';
import { gameAudio } from '@/games/shared/feedback/gameAudio';
import { useOnboardingStore } from '@/store/onboardingStore';
import { colors, layout, radius, spacing } from '@/theme';

import { CircuitBoard } from './components/CircuitBoard';
import { useCircuitGame } from './hooks/useCircuitGame';
import { CircuitCompletionResult } from './types';

interface CircuitGameScreenProps {
  puzzle?: CircuitPuzzleDefinition;
  onExit?: () => void;
  onSkip?: () => void;
  onComplete: (result: CircuitCompletionResult) => void;
  submitting?: boolean;
  error?: string | null;
}

export function CircuitGameScreen({
  puzzle = STAGE_ONE_CIRCUIT_PUZZLE,
  onExit,
  onSkip,
  onComplete,
  submitting = false,
  error = null,
}: CircuitGameScreenProps) {
  const soundMuted = useOnboardingStore((s) => s.soundMuted);
  const toggleSoundMuted = useOnboardingStore((s) => s.toggleSoundMuted);
  const circuitTutorialDone = useOnboardingStore((s) => s.circuitTutorialDone);
  const markCircuitTutorialDone = useOnboardingStore(
    (s) => s.markCircuitTutorialDone
  );

  const [windowDims, setWindowDims] = useState(() => Dimensions.get('window'));
  const [hintOpen, setHintOpen] = useState(false);

  useEffect(() => {
    gameAudio.setMuted(soundMuted);
  }, [soundMuted]);

  useEffect(() => {
    const sub = Dimensions.addEventListener('change', ({ window }: { window: ScaledSize }) => {
      setWindowDims(window);
    });
    return () => sub.remove();
  }, []);

  const {
    board,
    connectivity,
    session,
    getElapsedMs,
    timerActive,
    isInteractive,
    showTutorial,
    resetToken,
    handlePressTile,
    handleRestart,
    abandon,
  } = useCircuitGame({
    puzzle,
    initialShowTutorial: !circuitTutorialDone,
    onTutorialDismissed: () => {
      void markCircuitTutorialDone();
    },
    onSolved: onComplete,
  });

  const handleToggleMute = useCallback(() => {
    void toggleSoundMuted().then((muted) => {
      gameAudio.setMuted(muted);
    });
  }, [toggleSoundMuted]);

  const handleExitPress = useCallback(() => {
    if (!onExit) return;
    gameAudio.play('ui_tap');
    abandon();
    onExit();
  }, [onExit, abandon]);

  const handleOpenHint = useCallback(() => {
    gameAudio.play('ui_tap');
    setHintOpen(true);
  }, []);

  const handleSkipPress = useCallback(() => {
    if (!onSkip || !isInteractive || submitting) return;
    gameAudio.play('ui_tap');
    abandon();
    onSkip();
  }, [onSkip, isInteractive, submitting, abandon]);

  const handleRestartPress = useCallback(() => {
    if (!isInteractive) return;
    if (board.moveCount >= 3 && Platform.OS !== 'web') {
      Alert.alert(
        'Restart puzzle?',
        'This resets your moves and returns the tiles to their starting positions.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Restart', style: 'destructive', onPress: handleRestart },
        ]
      );
      return;
    }
    handleRestart();
  }, [isInteractive, board.moveCount, handleRestart]);

  const stageLabel = `STAGE ${String(puzzle.stageNumber).padStart(2, '0')}`;
  const boardMaxWidth = Math.min(
    windowDims.width - layout.screenPaddingX * 2 - 20,
    376
  );
  // Reserve comfortable vertical breathing room for header, title, HUD, instruction & restart
  const boardMaxHeight = Math.max(250, windowDims.height - 330);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <GameHeader
          stageLabel={stageLabel}
          soundMuted={soundMuted}
          onToggleMute={handleToggleMute}
          onBack={onExit ? handleExitPress : undefined}
          backIcon="home"
          onHint={handleOpenHint}
        />

        <View style={styles.titleBlock}>
          <AppText variant="pageHeading" style={styles.gameTitle}>
            {puzzle.title}
          </AppText>
          <AppText variant="supporting" tone="secondary" style={styles.tagline}>
            {puzzle.tagline}
          </AppText>
        </View>

        <GameHUD
          moves={board.moveCount}
          getElapsedMs={getElapsedMs}
          timerActive={timerActive}
          energizedCount={connectivity.energizedCount}
          totalTiles={board.rows * board.cols}
          solved={connectivity.bulbReached}
        />

        <View style={styles.boardSection}>
          <CircuitBoard
            board={board}
            connectivity={connectivity}
            boardMaxWidth={boardMaxWidth}
            boardMaxHeight={boardMaxHeight}
            showTutorial={showTutorial}
            tutorialTargetPos={puzzle.tutorialTargetPos}
            interactive={isInteractive && !submitting}
            resetToken={resetToken}
            onPressTile={handlePressTile}
          />
        </View>

        <View style={styles.footer}>
          {connectivity.bulbReached || session.lifecycle === 'completing' ? (
            <View style={styles.solvedBanner}>
              {submitting ? (
                <ActivityIndicator size="small" color={colors.brand.cobalt} />
              ) : null}
              <AppText variant="supporting" tone="cobalt" style={styles.solvedText}>
                {submitting ? 'Saving your connection...' : 'Connection complete!'}
              </AppText>
            </View>
          ) : (
            <View style={styles.instructionRow}>
              <RotateCw size={14} color={colors.brand.cobalt} strokeWidth={2.3} />
              <AppText variant="caption" tone="secondary" style={styles.instructionText}>
                Tap to rotate. Connect the power source to the bulb.
              </AppText>
            </View>
          )}

          {error ? (
            <AppText variant="caption" tone="error" style={styles.errorText}>
              {error}
            </AppText>
          ) : null}

          <View style={styles.actionRow}>
            <Pressable
              onPress={handleRestartPress}
              disabled={!isInteractive || board.moveCount === 0}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Restart puzzle"
              style={({ pressed }) => [
                styles.restartBtn,
                (!isInteractive || board.moveCount === 0) && styles.restartDisabled,
                pressed && styles.pressed,
              ]}
            >
              <RotateCcw size={14} color={colors.text.secondary} strokeWidth={2.2} />
              <AppText variant="caption" tone="secondary" style={styles.restartText}>
                Restart board
              </AppText>
            </Pressable>

            {onSkip ? (
              <Pressable
                onPress={handleSkipPress}
                disabled={!isInteractive || submitting}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Skip stage and unlock next stage"
                style={({ pressed }) => [
                  styles.skipBtn,
                  (!isInteractive || submitting) && styles.restartDisabled,
                  pressed && styles.pressed,
                ]}
              >
                <SkipForward size={14} color={colors.brand.cobalt} strokeWidth={2.2} />
                <AppText variant="caption" tone="cobalt" style={styles.restartText}>
                  Skip stage
                </AppText>
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>

      <Modal
        visible={hintOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setHintOpen(false)}
      >
        <View style={styles.hintBackdrop}>
          <Pressable
            style={styles.hintDismissArea}
            onPress={() => setHintOpen(false)}
          />
          <Surface tone="surface" style={styles.hintCard}>
            <View style={styles.hintHeader}>
              <View style={styles.hintTitleRow}>
                <HelpCircle size={18} color={colors.brand.cobalt} strokeWidth={2.3} />
                <AppText variant="cardHeading">How to play circuit.</AppText>
              </View>
              <Pressable
                onPress={() => setHintOpen(false)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Close hint"
                style={styles.hintCloseBtn}
              >
                <X size={16} color={colors.text.secondary} strokeWidth={2.2} />
              </Pressable>
            </View>

            <AppText variant="body" tone="secondary">
              Tap any wire tile to rotate it clockwise and guide electricity from the blue power source to the light bulb.
            </AppText>

            <Surface tone="stone" style={styles.hintTipBox}>
              <AppText variant="supporting" tone="primary" style={styles.hintTipText}>
                You do not have to use all the tiles. Just make a continuous path to light up the bulb!
              </AppText>
            </Surface>

            <Button
              label="Got it"
              onPress={() => {
                gameAudio.play('ui_tap');
                setHintOpen(false);
              }}
            />
          </Surface>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  container: {
    flex: 1,
    paddingHorizontal: layout.screenPaddingX,
    paddingTop: spacing.sm,
    paddingBottom: spacing.base,
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  titleBlock: {
    alignItems: 'center',
    gap: 2,
  },
  gameTitle: {
    fontSize: 30,
    lineHeight: 34,
    letterSpacing: -1.1,
    textAlign: 'center',
  },
  tagline: {
    textAlign: 'center',
  },
  boardSection: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  instructionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm,
  },
  instructionText: {
    textAlign: 'center',
    flexShrink: 1,
  },
  solvedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.interactive.primarySubtle,
  },
  solvedText: {
    fontWeight: '700',
  },
  errorText: {
    textAlign: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  restartBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.background.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  skipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.interactive.primarySubtle,
    borderWidth: 1,
    borderColor: '#C5CEF5',
  },
  restartDisabled: {
    opacity: 0.45,
  },
  restartText: {
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.72,
  },
  hintBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 23, 23, 0.42)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: layout.screenPaddingX,
  },
  hintDismissArea: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  hintCard: {
    width: '100%',
    maxWidth: 340,
    gap: spacing.md,
  },
  hintHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  hintTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  hintCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.background.primary,
    borderWidth: 1,
    borderColor: colors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hintTipBox: {
    padding: spacing.md,
  },
  hintTipText: {
    fontWeight: '600',
  },
});
