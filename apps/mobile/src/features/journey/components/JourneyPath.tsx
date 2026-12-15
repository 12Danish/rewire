import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { colors } from '@/theme';
import { JourneyLayout, RoadSegment } from '../journeyLayout';

const AnimatedPath = Animated.createAnimatedComponent(Path);

interface JourneyPathProps {
  layout: JourneyLayout;
  celebratingSegmentIndex: number | null;
}

function AnimatedCompletedSegment({
  segment,
  isCelebrating,
  reducedMotion,
}: {
  segment: RoadSegment;
  isCelebrating: boolean;
  reducedMotion: boolean;
}) {
  const dashOffset = useSharedValue(
    isCelebrating && !reducedMotion ? segment.length : 0
  );

  useEffect(() => {
    if (isCelebrating && !reducedMotion) {
      dashOffset.value = segment.length;
      dashOffset.value = withTiming(0, {
        duration: 680,
        easing: Easing.out(Easing.cubic),
      });
    } else {
      dashOffset.value = 0;
    }
  }, [isCelebrating, reducedMotion, segment.length, dashOffset]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: dashOffset.value,
  }));

  return (
    <>
      <AnimatedPath
        d={segment.d}
        stroke="#DC487A"
        strokeWidth={17}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        strokeDasharray={`${segment.length} ${segment.length}`}
        animatedProps={animatedProps}
      />
      <AnimatedPath
        d={segment.d}
        stroke={colors.neural.active}
        strokeWidth={12}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        strokeDasharray={`${segment.length} ${segment.length}`}
        animatedProps={animatedProps}
      />
    </>
  );
}

function FrontierEnergyPulse({
  segment,
  reducedMotion,
}: {
  segment: RoadSegment;
  reducedMotion: boolean;
}) {
  const pulseLen = 22;
  const gapLen = Math.max(40, segment.length);
  const progress = useSharedValue(pulseLen);

  useEffect(() => {
    if (reducedMotion) return;
    progress.value = pulseLen;
    progress.value = withRepeat(
      withTiming(-segment.length, {
        duration: 2400,
        easing: Easing.inOut(Easing.ease),
      }),
      -1,
      false
    );
  }, [reducedMotion, segment.length, progress]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: progress.value,
  }));

  if (reducedMotion) return null;

  return (
    <AnimatedPath
      d={segment.d}
      stroke={colors.neural.pulse}
      strokeWidth={6}
      strokeLinecap="round"
      fill="none"
      opacity={0.78}
      strokeDasharray={`${pulseLen} ${gapLen}`}
      animatedProps={animatedProps}
    />
  );
}

/**
 * Layers 4 & 5: Complete base stone road rendered through exact stage centers,
 * plus Noodle-pink completed segments and subtle frontier progression energy.
 */
export function JourneyPath({ layout, celebratingSegmentIndex }: JourneyPathProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const { contentWidth, canvasHeight, fullPathD, segments, nodes } = layout;

  if (!fullPathD || nodes.length === 0) {
    return null;
  }

  // Last completed or skipped segment leading directly into the current playable stage
  const frontierIndex = segments.findIndex(
    (seg, i) =>
      (nodes[i]?.stage.status === 'completed' ||
        nodes[i]?.stage.status === 'skipped') &&
      nodes[i + 1]?.stage.status === 'current'
  );

  return (
    <View
      pointerEvents="none"
      style={[styles.root, { width: contentWidth, height: canvasHeight }]}
    >
      <Svg width={contentWidth} height={canvasHeight}>
        {/* Layer 4: Continuous inactive base road passing through every node center */}
        <Path
          d={fullPathD}
          stroke={colors.map.roadOutline}
          strokeWidth={28}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <Path
          d={fullPathD}
          stroke={colors.map.roadBase}
          strokeWidth={22}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <Path
          d={fullPathD}
          stroke={colors.map.roadCenterline}
          strokeWidth={2.5}
          strokeDasharray="6 10"
          strokeLinecap="round"
          fill="none"
        />

        {/* Layer 5: Completed road overlay in Noodle Pink (dashed muted line if skipped) */}
        {segments.map((segment, i) => {
          const st = nodes[i]?.stage.status;
          if (st === 'skipped') {
            return (
              <Path
                key={`skip-${segment.fromStageNumber}-${segment.toStageNumber}`}
                d={segment.d}
                stroke="#B8B0A2"
                strokeWidth={8}
                strokeDasharray="8 10"
                strokeLinecap="round"
                fill="none"
              />
            );
          }
          if (st !== 'completed') return null;

          return (
            <AnimatedCompletedSegment
              key={`done-${segment.fromStageNumber}-${segment.toStageNumber}`}
              segment={segment}
              isCelebrating={celebratingSegmentIndex === i}
              reducedMotion={reducedMotion}
            />
          );
        })}

        {/* Active energy pulse travelling toward the next unlocked stage */}
        {frontierIndex >= 0 && segments[frontierIndex] ? (
          <FrontierEnergyPulse
            segment={segments[frontierIndex]}
            reducedMotion={reducedMotion}
          />
        ) : null}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 4,
  },
});
