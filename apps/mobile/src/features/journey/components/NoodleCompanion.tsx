import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '@/components';
import { AnimatedNoodle } from '@/features/awakening/components/AnimatedNoodle';
import { NoodlePose } from '@/features/awakening/types';
import { colors, radius } from '@/theme';
import { Point2D } from '../journeyLayout';

const COMPANION_WIDTH = 114;

interface NoodleCompanionProps {
  anchor: Point2D;
  side: 'left' | 'right';
  dialogue: string;
  celebrating?: boolean;
}

/**
 * Layer 8: Noodle travelling companion positioned cleanly beside the active stage.
 * Smoothly moves between anchors with a brief celebration hop when stages unlock.
 */
export function NoodleCompanion({
  anchor,
  side,
  dialogue,
  celebrating = false,
}: NoodleCompanionProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const [pose, setPose] = useState<NoodlePose>(celebrating ? 'celebrate' : 'idle');

  const posX = useSharedValue(anchor.x - COMPANION_WIDTH / 2);
  const posY = useSharedValue(anchor.y - 54);
  const bobY = useSharedValue(0);
  const scale = useSharedValue(reducedMotion ? 1 : 0.86);

  // Subtle entrance + idle float
  useEffect(() => {
    if (reducedMotion) {
      scale.value = 1;
      bobY.value = 0;
      return;
    }

    scale.value = withSpring(1, { damping: 12, stiffness: 200 });
    bobY.value = withRepeat(
      withSequence(
        withTiming(-4, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
  }, [reducedMotion, scale, bobY]);

  // Smooth jump transition whenever Noodle's anchor changes (stage unlock)
  useEffect(() => {
    const targetLeft = anchor.x - COMPANION_WIDTH / 2;
    const targetTop = anchor.y - 54;

    if (reducedMotion) {
      posX.value = targetLeft;
      posY.value = targetTop;
      return;
    }

    posX.value = withSpring(targetLeft, { damping: 15, stiffness: 140 });
    posY.value = withSpring(targetTop, { damping: 14, stiffness: 140 });
  }, [anchor.x, anchor.y, reducedMotion, posX, posY]);

  useEffect(() => {
    if (!celebrating) {
      setPose('idle');
      return;
    }
    setPose('celebrate');
    const t = setTimeout(() => setPose('idle'), 1700);
    return () => clearTimeout(t);
  }, [celebrating]);

  const animatedContainerStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: posX.value },
      { translateY: posY.value + bobY.value },
      { scale: scale.value },
    ],
  }));

  const tailOffset = side === 'left' ? 14 : -14;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.root,
        { width: COMPANION_WIDTH },
        animatedContainerStyle,
      ]}
    >
      {/* Compact Speech Bubble with pointer tail aimed toward Noodle */}
      <View style={styles.bubbleWrap}>
        <View style={styles.bubble}>
          <AppText variant="caption" tone="primary" style={styles.bubbleText}>
            {dialogue}
          </AppText>
        </View>
        <Svg
          width={14}
          height={8}
          viewBox="0 0 14 8"
          style={[styles.tailSvg, { transform: [{ translateX: tailOffset }] }]}
        >
          <Path d="M 1 0 L 7 7 L 13 0 Z" fill={colors.background.surface} />
          <Path
            d="M 1 0 L 7 7 L 13 0"
            stroke="#DED6C8"
            strokeWidth={1.3}
            fill="none"
          />
        </Svg>
      </View>

      <AnimatedNoodle size={76} pose={pose} includeCelebrate />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    left: 0,
    alignItems: 'center',
    zIndex: 8,
  },
  bubbleWrap: {
    alignItems: 'center',
    marginBottom: -2,
  },
  bubble: {
    backgroundColor: colors.background.surface,
    borderWidth: 1.2,
    borderColor: '#DED6C8',
    borderRadius: radius.md,
    paddingHorizontal: 9,
    paddingVertical: 5,
    maxWidth: 112,
  },
  bubbleText: {
    fontSize: 11,
    lineHeight: 14,
    textAlign: 'center',
  },
  tailSvg: {
    marginTop: -1,
  },
});
