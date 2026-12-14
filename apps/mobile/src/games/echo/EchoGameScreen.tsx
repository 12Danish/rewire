import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HelpCircle, SkipForward, X } from 'lucide-react-native';

import { AppText, Button } from '@/components';
import { GameHeader } from '@/games/shared/components';
import { gameAudio } from '@/games/shared/feedback/gameAudio';
import { gameHaptics } from '@/games/shared/feedback/gameHaptics';
import { useOnboardingStore } from '@/store/onboardingStore';
import { colors, layout, radius, spacing } from '@/theme';

import { selectEchoChallenge } from './config/challengePool';
import { ECHO_CONFIG, ECHO_ROUNDS_CONFIG } from './config/echoConfig';
import {
  createEchoGameState,
  getCurrentExpectedSequence,
} from './engine/sequenceRecall';
import { EchoNodeId } from './engine/types';
import { EchoBoard } from './components/EchoBoard';
import { EchoInstruction } from './components/EchoInstruction';
import {
  EchoRecallDots,
  EchoRoundProgress,
} from './components/EchoRoundProgress';
import { EchoCompletionResult } from './types';

interface EchoGameScreenProps {
  onExit?: () => void;
  onSkip?: () => void;
  onComplete?: (result: EchoCompletionResult) => void | Promise<void>;
  challengeIndex?: number;
  submitting?: boolean;
  error?: string | null;
}

const EMPTY_NODE_SET: ReadonlySet<EchoNodeId> = new Set();

/**
 * Stage 2: echo. screen shell (Phase 2).
 * Composes the shared GameHeader, editorial title, round indicator, dynamic
 * phase prompt, responsive 9-node SVG constellation, recall pips, Hint modal,
 * and Skip stage footer. Observation playback, dissolution, and continuous
 * finger tracing hook directly into this shell in Milestone B.
 */
export function EchoGameScreen({
  onExit,
  onSkip,
  challengeIndex = 0,
  submitting = false,
  error = null,
}: EchoGameScreenProps) {
  const { width, height } = useWindowDimensions();
  const soundMuted = useOnboardingStore((s) => s.soundMuted);
  const toggleSoundMuted = useOnboardingStore((s) => s.toggleSoundMuted);

  const [showHintModal, setShowHintModal] = useState(false);

  const challenge = useMemo(
    () => selectEchoChallenge(challengeIndex),
    [challengeIndex]
  );
  const [gameState] = useState(() => createEchoGameState(challenge));

  useEffect(() => {
    gameAudio.setMuted(soundMuted);
  }, [soundMuted]);

  useEffect(() => {
    void gameAudio.preloadEchoSounds();
  }, []);

  // Responsive square board sized to guarantee zero scrolling on 360x800+ phones
  const boardSize = useMemo(() => {
    const horizontalCap = Math.min(width - layout.screenPaddingX * 2, 380);
    const verticalCap = Math.max(230, height * 0.46);
    return Math.round(Math.max(230, Math.min(horizontalCap, verticalCap)));
  }, [width, height]);

  const expectedSequence = getCurrentExpectedSequence(gameState);
  const roundCfg =
    ECHO_ROUNDS_CONFIG[
      Math.min(gameState.roundIndex, ECHO_ROUNDS_CONFIG.length - 1)
    ];

  const handleToggleMute = async () => {
    const next = await toggleSoundMuted();
    gameAudio.setMuted(next);
    if (!next) {
      gameAudio.play('ui_tap');
    }
  };

  const handleOpenHint = () => {
    gameAudio.play('ui_tap');
    gameHaptics.trigger('selection');
    setShowHintModal(true);
  };

  const handleCloseHint = () => {
    gameAudio.play('ui_tap');
    setShowHintModal(false);
  };

  const handleExitPress = () => {
    if (!onExit) return;
    gameAudio.play('ui_tap');
    gameHaptics.trigger('selection');
    onExit();
  };

  const handleSkipPress = () => {
    if (!onSkip || submitting) return;
    gameAudio.play('ui_tap');
    gameHaptics.trigger('selection');
    onSkip();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.topGroup}>
          <GameHeader
            stageLabel="STAGE 02"
            soundMuted={soundMuted}
            onToggleMute={() => void handleToggleMute()}
            onBack={onExit ? handleExitPress : undefined}
            backIcon="home"
            onHint={handleOpenHint}
          />

          <View style={styles.titleBlock}>
            <AppText variant="pageHeading" style={styles.gameTitle}>
              echo.
            </AppText>
            <AppText variant="supporting" tone="secondary" style={styles.tagline}>
              Every thought leaves a trace.
            </AppText>
          </View>

          <EchoRoundProgress
            totalRounds={ECHO_CONFIG.totalRounds}
            currentRoundIndex={gameState.roundIndex}
            roundResults={gameState.roundResults}
          />

          <EchoInstruction
            phase={gameState.phase}
            roundIndex={gameState.roundIndex}
            showTutorialCopy={gameState.roundIndex === 0}
          />
        </View>

        <View style={styles.boardSection}>
          <EchoBoard
            boardSize={boardSize}
            activeNodeIds={EMPTY_NODE_SET}
            recalledNodeIds={EMPTY_NODE_SET}
            interactive={gameState.phase === 'recalling'}
          />

          <EchoRecallDots
            expectedCount={expectedSequence.length || roundCfg.sequenceLength}
            recalledCount={gameState.recalledNodes.length}
            isError={gameState.phase === 'round_failure'}
          />
        </View>

        <View style={styles.footer}>
          {error ? (
            <AppText variant="caption" tone="error" style={styles.errorText}>
              {error}
            </AppText>
          ) : null}

          <View style={styles.actionRow}>
            {onSkip ? (
              <Pressable
                onPress={handleSkipPress}
                disabled={submitting}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Skip stage"
                style={({ pressed }) => [
                  styles.skipBtn,
                  submitting && styles.disabledBtn,
                  pressed && !submitting && styles.pressed,
                ]}
              >
                <SkipForward
                  size={14}
                  color={colors.text.secondary}
                  strokeWidth={2.2}
                />
                <AppText variant="caption" tone="secondary" style={styles.skipText}>
                  Skip stage
                </AppText>
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>

      {/* Concise Hint Modal */}
      <Modal
        visible={showHintModal}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={handleCloseHint}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={styles.modalBackdropPress}
            onPress={handleCloseHint}
            accessibilityLabel="Dismiss hint"
          />
          <View style={styles.hintCard}>
            <View style={styles.hintHeader}>
              <View style={styles.hintTitleRow}>
                <HelpCircle
                  size={18}
                  color={colors.brand.cobalt}
                  strokeWidth={2.3}
                />
                <AppText variant="cardHeading">How to play echo.</AppText>
              </View>
              <Pressable
                onPress={handleCloseHint}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Close hint"
                style={styles.closeBtn}
              >
                <X size={16} color={colors.text.secondary} strokeWidth={2.2} />
              </Pressable>
            </View>

            <AppText variant="body" tone="secondary">
              Watch the pink signal travel between the constellation nodes, then
              wait for the path to dissolve.
            </AppText>

            <View style={styles.hintTipBox}>
              <AppText variant="supporting" tone="primary" style={styles.hintTipText}>
                Trace the same path with your finger or tap each node in order.
                Complete at least 1 of 3 rounds to unlock the next stage!
              </AppText>
            </View>

            <Button label="Got it" onPress={handleCloseHint} />
          </View>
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
  },
  topGroup: {
    gap: spacing.sm,
  },
  titleBlock: {
    alignItems: 'center',
    gap: 2,
  },
  gameTitle: {
    fontSize: 28,
    lineHeight: 32,
    letterSpacing: -0.9,
  },
  tagline: {
    textAlign: 'center',
  },
  boardSection: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  footer: {
    alignItems: 'center',
    gap: spacing.xs,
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
  skipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.background.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  skipText: {
    fontWeight: '600',
  },
  disabledBtn: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.97 }],
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 23, 23, 0.36)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: layout.screenPaddingX,
  },
  modalBackdropPress: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  hintCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.brand.ink,
    padding: spacing.lg,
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
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: radius.full,
    backgroundColor: colors.background.primary,
    borderWidth: 1,
    borderColor: colors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hintTipBox: {
    backgroundColor: colors.neural.subtle,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.neural.active,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  hintTipText: {
    fontWeight: '600',
  },
});
