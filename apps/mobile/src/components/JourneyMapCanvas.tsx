import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Check, Lock, Play, Star } from 'lucide-react-native';

import { StageNode } from '@/api/client';
import { AppText } from '@/components/AppText';
import { AnimatedNoodle } from '@/features/awakening/components/AnimatedNoodle';
import { colors, radius, spacing } from '@/theme';

const PILLAR_COLORS: Record<StageNode['pillar'], string> = {
  focus: colors.brand.cobalt,
  logic: colors.brand.mustard,
  synthesis: colors.brand.vermilion,
};

// Alternating X offsets to align stage medallions onto the winding Bauhaus S-road
const NODE_ALIGNMENTS: ('center' | 'left' | 'right')[] = [
  'center',
  'left',
  'right',
  'left',
  'center',
];

function getStars(bestScore: number | null): number {
  if (bestScore === null) return 0;
  if (bestScore >= 90) return 3;
  if (bestScore >= 70) return 2;
  return 1;
}

interface JourneyMapCanvasProps {
  stages: StageNode[];
  onStagePress: (stage: StageNode) => void;
  noodleCaption?: string;
}

export function JourneyMapCanvas({
  stages,
  onStagePress,
  noodleCaption,
}: JourneyMapCanvasProps) {
  const currentIndex = stages.findIndex((s) => s.status === 'current');
  const currentStage = currentIndex >= 0 ? stages[currentIndex] : undefined;
  const noodleRowIndex =
    currentIndex >= 0 ? currentIndex : Math.max(0, stages.length - 1);

  const speechText =
    noodleCaption ??
    (currentStage ? `Stage ${currentStage.stage_number} is up!` : 'All stages cleared!');

  return (
    <View style={styles.mapCanvas}>
      {/* Decorative Bauhaus Winding SVG Road */}
      <View style={styles.svgRoadLayer} pointerEvents="none">
        <Svg
          width="100%"
          height={Math.max(1, stages.length) * 146}
          viewBox="0 0 320 730"
        >
          {/* Warm Stone Bauhaus Road */}
          <Path
            d="M 160 40 C 160 110, 75 110, 75 185 C 75 260, 245 260, 245 335 C 245 410, 80 410, 80 485 C 80 560, 160 560, 160 650"
            stroke={colors.brand.stone}
            strokeWidth={34}
            strokeLinecap="round"
            fill="none"
          />
          {/* Crisp Cream Dashed Centerline */}
          <Path
            d="M 160 40 C 160 110, 75 110, 75 185 C 75 260, 245 260, 245 335 C 245 410, 80 410, 80 485 C 80 560, 160 560, 160 650"
            stroke={colors.brand.cream}
            strokeWidth={3}
            strokeDasharray="8 10"
            strokeLinecap="round"
            fill="none"
          />
          {/* Minimal Bauhaus Geometric Accent Dots */}
          <Circle cx={275} cy={135} r={10} fill={colors.brand.mustard} opacity={0.45} />
          <Circle cx={42} cy={320} r={12} fill={colors.brand.vermilion} opacity={0.35} />
          <Circle cx={278} cy={510} r={9} fill={colors.brand.cobalt} opacity={0.35} />
        </Svg>
      </View>

      {/* Stage Medallions + Dynamic Noodle Companion beside Active Stage */}
      {stages.map((stage, index) => {
        const align = NODE_ALIGNMENTS[index % NODE_ALIGNMENTS.length];
        const pillarColor = PILLAR_COLORS[stage.pillar];
        const isCompleted = stage.status === 'completed';
        const isCurrent = stage.status === 'current';
        const isProLocked = stage.status === 'pro_locked';
        const isLocked = stage.status === 'locked' || isProLocked;
        const stars = getStars(stage.best_score);
        const showNoodleHere = index === noodleRowIndex;
        const noodleOnLeft = align === 'right';
        const isCompactCenter = align === 'center';

        return (
          <View
            key={stage.stage_number}
            style={[
              styles.nodeRow,
              align === 'left' && styles.alignLeft,
              align === 'right' && styles.alignRight,
              align === 'center' && styles.alignCenter,
            ]}
          >
            {showNoodleHere ? (
              <View
                pointerEvents="none"
                style={[
                  styles.noodleFloater,
                  noodleOnLeft ? styles.noodleLeft : styles.noodleRight,
                ]}
              >
                <AnimatedNoodle size={isCompactCenter ? 58 : 74} pose="idle" />
                <View style={styles.speechBubble}>
                  <AppText variant="caption" tone="primary" style={styles.speechText}>
                    {speechText}
                  </AppText>
                </View>
              </View>
            ) : null}

            <Pressable
              onPress={() => onStagePress(stage)}
              disabled={stage.status === 'locked'}
              accessibilityRole="button"
              accessibilityLabel={`Stage ${stage.stage_number}: ${stage.title}`}
              style={({ pressed }) => [
                styles.medallionWrap,
                pressed && stage.status !== 'locked' && styles.pressed,
              ]}
            >
              {/* 3-Star Mastery Row */}
              <View style={styles.starsRow}>
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    size={15}
                    color={
                      n <= stars ? colors.brand.mustard : colors.border.default
                    }
                    fill={n <= stars ? colors.brand.mustard : 'transparent'}
                    strokeWidth={2.2}
                  />
                ))}
              </View>

              {/* Outer Ring for Current Active Stage */}
              <View
                style={[
                  styles.medallionRing,
                  isCurrent && styles.medallionRingActive,
                ]}
              >
                <View
                  style={[
                    styles.medallionCircle,
                    {
                      backgroundColor: isLocked
                        ? colors.brand.stone
                        : isCompleted
                          ? colors.feedback.success
                          : pillarColor,
                    },
                  ]}
                >
                  {isCompleted ? (
                    <Check size={28} color={colors.text.inverse} strokeWidth={3} />
                  ) : isLocked ? (
                    <Lock size={24} color={colors.text.muted} strokeWidth={2.2} />
                  ) : (
                    <Play
                      size={26}
                      color={
                        stage.pillar === 'logic'
                          ? colors.brand.ink
                          : colors.text.inverse
                      }
                      strokeWidth={2.5}
                    />
                  )}
                </View>
              </View>

              {/* Compact Editorial Stage Label */}
              <View style={styles.nodeLabelCard}>
                <AppText
                  variant="label"
                  style={{
                    color: isLocked ? colors.text.muted : pillarColor,
                  }}
                >
                  STAGE {stage.stage_number}
                  {isProLocked ? ' · PRO' : ''}
                </AppText>
                <AppText
                  variant="caption"
                  tone={isLocked ? 'muted' : 'primary'}
                  style={styles.nodeTitle}
                  numberOfLines={2}
                >
                  {stage.title}
                </AppText>
              </View>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  mapCanvas: {
    position: 'relative',
    paddingVertical: spacing.sm,
    gap: spacing.xl,
  },
  svgRoadLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  nodeRow: {
    width: '100%',
    position: 'relative',
    zIndex: 3,
  },
  alignCenter: {
    alignItems: 'center',
  },
  alignLeft: {
    alignItems: 'flex-start',
    paddingLeft: 18,
  },
  alignRight: {
    alignItems: 'flex-end',
    paddingRight: 18,
  },
  noodleFloater: {
    position: 'absolute',
    top: 14,
    alignItems: 'center',
    gap: 4,
    zIndex: 4,
    maxWidth: 118,
  },
  noodleRight: {
    right: 4,
  },
  noodleLeft: {
    left: 4,
  },
  speechBubble: {
    backgroundColor: colors.background.surface,
    borderWidth: 1.5,
    borderColor: colors.brand.ink,
    borderRadius: radius.md,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  speechText: {
    textAlign: 'center',
  },
  medallionWrap: {
    alignItems: 'center',
    gap: 6,
    width: 150,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  starsRow: {
    flexDirection: 'row',
    gap: 4,
  },
  medallionRing: {
    padding: 5,
    borderRadius: radius.full,
    borderWidth: 3,
    borderColor: 'transparent',
  },
  medallionRingActive: {
    borderColor: colors.brand.cobalt,
    backgroundColor: colors.background.primary,
  },
  medallionCircle: {
    width: 72,
    height: 72,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.brand.ink,
  },
  nodeLabelCard: {
    backgroundColor: colors.background.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
    width: '100%',
  },
  nodeTitle: {
    textAlign: 'center',
    marginTop: 2,
  },
});
