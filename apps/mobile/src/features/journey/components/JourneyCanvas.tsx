import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { StageNode } from '@/api/client';
import { AppText } from '@/components';
import { soundController } from '@/lib/soundController';
import { colors, radius, spacing } from '@/theme';
import { JourneyLayout, computeJourneyLayout } from '../journeyLayout';
import { ALL_CLEARED_NOODLE_LINE, getStageMeta } from '../stageMeta';
import { JourneyBackground } from './JourneyBackground';
import { JourneyMilestone } from './JourneyMilestone';
import { JourneyPath } from './JourneyPath';
import { NoodleCompanion } from './NoodleCompanion';
import { StageLabel } from './StageLabel';
import { StageNodeButton } from './StageNodeButton';

export interface JourneyCelebration {
  stageNumber: number;
  score: number;
  pointsEarned: number;
}

interface JourneyCanvasProps {
  stages: StageNode[];
  availableWidth: number;
  onStagePress: (stage: StageNode) => void;
  celebration?: JourneyCelebration | null;
  onCelebrationComplete?: () => void;
  onLayoutComputed?: (layout: JourneyLayout) => void;
  noodleCaption?: string;
  isProUser?: boolean;
}

function FloatingXpBurst({
  cx,
  cy,
  pointsEarned,
}: {
  cx: number;
  cy: number;
  pointsEarned: number;
}) {
  const reducedMotion = Boolean(useReducedMotion());
  const translateY = useSharedValue(0);
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (reducedMotion) return;
    translateY.value = withTiming(-32, {
      duration: 1400,
      easing: Easing.out(Easing.cubic),
    });
    opacity.value = withSequence(
      withTiming(1, { duration: 900 }),
      withTiming(0, { duration: 600 })
    );
  }, [reducedMotion, translateY, opacity]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.xpBurst,
        { top: Math.max(8, cy - 68), left: cx - 42 },
        animStyle,
      ]}
    >
      <AppText variant="label" tone="inverse" style={styles.xpBurstText}>
        +{pointsEarned} XP
      </AppText>
    </Animated.View>
  );
}

export function JourneyCanvas({
  stages,
  availableWidth,
  onStagePress,
  celebration = null,
  onCelebrationComplete,
  onLayoutComputed,
  noodleCaption,
  isProUser = false,
}: JourneyCanvasProps) {
  const layout = useMemo(
    () => computeJourneyLayout(stages, availableWidth),
    [stages, availableWidth]
  );

  const [activeCelebration, setActiveCelebration] =
    useState<JourneyCelebration | null>(null);
  const handledCelebrationRef = useRef<string | null>(null);
  const lastLayoutSigRef = useRef<string | null>(null);
  const onLayoutComputedRef = useRef(onLayoutComputed);
  onLayoutComputedRef.current = onLayoutComputed;

  useEffect(() => {
    const sig = `${layout.contentWidth}x${layout.canvasHeight}:${layout.nodes
      .map((n) => `${n.stage.stage_number}:${n.stage.status}`)
      .join(',')}`;
    if (lastLayoutSigRef.current === sig) return;
    lastLayoutSigRef.current = sig;
    onLayoutComputedRef.current?.(layout);
  }, [layout]);

  useEffect(() => {
    if (!celebration) return;
    const key = `${celebration.stageNumber}-${celebration.pointsEarned}-${celebration.score}`;
    if (handledCelebrationRef.current === key) return;
    handledCelebrationRef.current = key;

    setActiveCelebration(celebration);
    soundController.play('exercise_complete');

    const timer = setTimeout(() => {
      setActiveCelebration(null);
      onCelebrationComplete?.();
    }, 2400);

    return () => clearTimeout(timer);
  }, [celebration, onCelebrationComplete]);

  const currentNodeIndex = layout.nodes.findIndex(
    (n) => n.stage.status === 'current'
  );
  const fallbackIndex = Math.max(0, layout.nodes.length - 1);
  const noodleNode =
    currentNodeIndex >= 0
      ? layout.nodes[currentNodeIndex]
      : layout.nodes[fallbackIndex];

  const celebratingNodeIndex = activeCelebration
    ? layout.nodes.findIndex(
        (n) => n.stage.stage_number === activeCelebration.stageNumber
      )
    : -1;

  const celebrationBurstNode =
    celebratingNodeIndex >= 0 ? layout.nodes[celebratingNodeIndex] : null;

  const noodleDialogue = noodleCaption
    ? noodleCaption
    : currentNodeIndex >= 0 && noodleNode
      ? getStageMeta(
          noodleNode.stage.stage_number,
          noodleNode.stage.pillar,
          noodleNode.stage.title
        ).noodleLine
      : ALL_CLEARED_NOODLE_LINE;

  return (
    <View style={styles.outerCenter}>
      <View
        style={[
          styles.worldCanvas,
          { width: layout.contentWidth, height: layout.canvasHeight },
        ]}
      >
        {/* Layers 1-3: Warm Cream Sky, Extension Clouds & Illustrated World */}
        <JourneyBackground layout={layout} />

        {/* Layers 4-5: Continuous Base Road + Completed Pink Overlay & Pulse */}
        <JourneyPath
          layout={layout}
          celebratingSegmentIndex={
            celebratingNodeIndex >= 0 ? celebratingNodeIndex : null
          }
        />

        {/* Layer 6: Tactile Stage Medallions & Stage 5 Summit */}
        {layout.nodes.map((node) => {
          const isJustCompleted =
            activeCelebration?.stageNumber === node.stage.stage_number;
          const isJustUnlocked =
            activeCelebration !== null &&
            node.stage.status === 'current' &&
            node.stage.stage_number === activeCelebration.stageNumber + 1;

          if (node.isMilestone) {
            return (
              <JourneyMilestone
                key={node.stage.stage_number}
                stage={node.stage}
                cx={node.cx}
                cy={node.cy}
                nodeRadius={node.radius}
                onPress={onStagePress}
                animateStars={isJustCompleted}
                animateUnlock={isJustUnlocked}
                isProUser={isProUser}
              />
            );
          }

          return (
            <StageNodeButton
              key={node.stage.stage_number}
              stage={node.stage}
              cx={node.cx}
              cy={node.cy}
              nodeRadius={node.radius}
              onPress={onStagePress}
              animateStars={isJustCompleted}
              animateUnlock={isJustUnlocked}
              isProUser={isProUser}
            />
          );
        })}

        {/* Layer 7: Compact Editorial Stage Labels (Positioned Off-Road) */}
        {layout.nodes.map((node) => {
          const meta = getStageMeta(
            node.stage.stage_number,
            node.stage.pillar,
            node.stage.title
          );
          return (
            <StageLabel
              key={`label-${node.stage.stage_number}`}
              stageNumber={node.stage.stage_number}
              shortTitle={meta.shortTitle}
              status={node.stage.status}
              anchor={node.labelAnchor}
            />
          );
        })}

        {/* Layer 8: Noodle Companion beside Current Active Stage */}
        {noodleNode ? (
          <NoodleCompanion
            anchor={noodleNode.noodleAnchor}
            side={noodleNode.noodleSide}
            dialogue={noodleDialogue}
            celebrating={Boolean(activeCelebration)}
          />
        ) : null}

        {/* Layer 9: Temporary +XP Burst During Stage Completion Sequence */}
        {celebrationBurstNode && activeCelebration ? (
          <FloatingXpBurst
            cx={celebrationBurstNode.cx}
            cy={celebrationBurstNode.cy}
            pointsEarned={activeCelebration.pointsEarned}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerCenter: {
    width: '100%',
    alignItems: 'center',
  },
  worldCanvas: {
    position: 'relative',
    overflow: 'hidden',
  },
  xpBurst: {
    position: 'absolute',
    width: 84,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.brand.cobalt,
    alignItems: 'center',
    zIndex: 9,
  },
  xpBurstText: {
    fontSize: 12,
    lineHeight: 15,
    fontVariant: ['tabular-nums'],
  },
});
