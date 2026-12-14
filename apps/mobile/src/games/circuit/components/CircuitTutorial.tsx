import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { RotateCw } from 'lucide-react-native';

import { AppText } from '@/components';
import { GridPos } from '@/games/circuit/engine';
import { colors, radius } from '@/theme';

interface CircuitTutorialProps {
  visible: boolean;
  targetPos: GridPos;
  tileSize: number;
  gap: number;
  depthHeight: number;
  reducedMotion: boolean;
}

/**
 * Non-blocking first-time board cue highlighting the first rotatable tile `(0,2)`.
 * Uses `pointerEvents="none"` so the user can immediately tap `(0,2)` or any other tile.
 */
export function CircuitTutorial({
  visible,
  targetPos,
  tileSize,
  gap,
  depthHeight,
  reducedMotion,
}: CircuitTutorialProps) {
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (!visible || reducedMotion) {
      pulse.value = 0;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 700, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 700, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
  }, [visible, reducedMotion, pulse]);

  const badgeStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -pulse.value * 4 }],
  }));

  const ringStyle = useAnimatedStyle(() => ({
    opacity: 0.72 - pulse.value * 0.4,
    transform: [{ scale: 1 + pulse.value * 0.08 }],
  }));

  if (!visible) return null;

  const left = targetPos.col * (tileSize + gap);
  const top = targetPos.row * (tileSize + depthHeight + gap);

  return (
    <View pointerEvents="none" style={styles.layer}>
      <Animated.View
        style={[
          styles.pulseRing,
          {
            left: left - 4,
            top: top - 4,
            width: tileSize + 8,
            height: tileSize + 8,
          },
          ringStyle,
        ]}
      />

      <Animated.View
        style={[
          styles.calloutWrap,
          {
            left: Math.max(0, left - 28),
            top: top + tileSize + depthHeight + 4,
          },
          badgeStyle,
        ]}
      >
        <View style={styles.calloutPill}>
          <RotateCw size={12} color={colors.text.inverse} strokeWidth={2.5} />
          <AppText variant="label" tone="inverse" style={styles.calloutText}>
            Tap to rotate
          </AppText>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 15,
  },
  pulseRing: {
    position: 'absolute',
    borderRadius: 17,
    borderWidth: 2.2,
    borderColor: colors.brand.cobalt,
  },
  calloutWrap: {
    position: 'absolute',
  },
  calloutPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.brand.cobalt,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  calloutText: {
    fontSize: 10,
    letterSpacing: 0.4,
  },
});
