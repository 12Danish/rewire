import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { colors } from '@/theme';
import { ProjectedEchoNode } from '../engine/types';

export type EchoNodeVisualState =
  | 'dormant'
  | 'hover'
  | 'active'
  | 'recalled'
  | 'error';

interface EchoNodeProps {
  node: ProjectedEchoNode;
  visualRadius: number;
  hitRadius: number;
  visualState: EchoNodeVisualState;
  /** Shared slow clock (0..1) for subtle resting breath without per-node timers */
  ambientClock?: SharedValue<number>;
  interactive?: boolean;
  onPress?: (node: ProjectedEchoNode) => void;
}

/**
 * Memoized Bauhaus tactile floating constellation node.
 * Renders a solid offset bottom depth slab, crisp surface, saturated Noodle-pink
 * core when activated, expanding halo ring, and vermilion shake on error.
 */
export const EchoNode = React.memo(function EchoNode({
  node,
  visualRadius,
  hitRadius,
  visualState,
  ambientClock,
  interactive = false,
  onPress,
}: EchoNodeProps) {
  const reducedMotion = Boolean(useReducedMotion());

  const popScale = useSharedValue(1);
  const shakeX = useSharedValue(0);
  const ringScale = useSharedValue(0.85);
  const ringOpacity = useSharedValue(0);

  useEffect(() => {
    if (visualState === 'active' || visualState === 'recalled') {
      if (reducedMotion) {
        popScale.value = 1;
        ringOpacity.value = 0;
        return;
      }
      popScale.value = withSequence(
        withSpring(1.16, { damping: 12, stiffness: 360, mass: 0.55 }),
        withSpring(1.0, { damping: 15, stiffness: 260, mass: 0.7 })
      );
      ringScale.value = 0.85;
      ringOpacity.value = 0.62;
      ringScale.value = withTiming(1.75, {
        duration: 420,
        easing: Easing.out(Easing.cubic),
      });
      ringOpacity.value = withTiming(0, {
        duration: 420,
        easing: Easing.out(Easing.quad),
      });
    } else if (visualState === 'hover') {
      popScale.value = reducedMotion
        ? 1.04
        : withSpring(1.07, { damping: 16, stiffness: 320 });
    } else if (visualState === 'error') {
      if (!reducedMotion) {
        shakeX.value = withSequence(
          withTiming(-5, { duration: 48 }),
          withTiming(5, { duration: 48 }),
          withTiming(-4, { duration: 48 }),
          withTiming(3, { duration: 48 }),
          withTiming(0, { duration: 48 })
        );
      }
      popScale.value = withTiming(1.04, { duration: 90 });
    } else {
      popScale.value = reducedMotion
        ? 1
        : withTiming(1, { duration: 180, easing: Easing.out(Easing.quad) });
      shakeX.value = 0;
    }
  }, [visualState, reducedMotion, popScale, shakeX, ringScale, ringOpacity]);

  const phaseOffset = (node.index * Math.PI * 2) / 9;

  const nodeAnimStyle = useAnimatedStyle(() => {
    const breath =
      !reducedMotion && visualState === 'dormant' && ambientClock
        ? 1 + Math.sin(ambientClock.value * Math.PI * 2 + phaseOffset) * 0.018
        : 1;

    return {
      transform: [
        { translateX: shakeX.value },
        { scale: popScale.value * breath },
      ],
    };
  }, [visualState, reducedMotion, phaseOffset]);

  const haloStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.value,
    transform: [{ scale: ringScale.value }],
  }));

  const isLit = visualState === 'active' || visualState === 'recalled';
  const isError = visualState === 'error';
  const isHover = visualState === 'hover';

  const depthFill = isError
    ? '#A63022'
    : isLit
      ? '#C83B6B'
      : isHover
        ? '#E69BB4'
        : '#CEC7B8';
  const faceFill = isError
    ? '#FCECEB'
    : isLit
      ? colors.neural.subtle
      : isHover
        ? '#FBF1F5'
        : '#EFECE4';
  const borderStroke = isError
    ? colors.brand.vermilion
    : isLit
      ? colors.neural.active
      : isHover
        ? colors.neural.active
        : colors.border.default;
  const coreFill = isError
    ? colors.brand.vermilion
    : isLit
      ? colors.neural.active
      : isHover
        ? '#F593B4'
        : '#B8B1A3';

  const svgDim = Math.ceil(visualRadius * 2 + 12);
  const cx = svgDim / 2;
  const cy = svgDim / 2 - 1.5;
  const hitDim = Math.max(56, Math.ceil(hitRadius * 2));

  return (
    <View
      pointerEvents={interactive ? 'box-none' : 'none'}
      style={[
        styles.anchor,
        {
          left: node.x - hitDim / 2,
          top: node.y - hitDim / 2,
          width: hitDim,
          height: hitDim,
        },
      ]}
    >
      {/* Expanding activation halo */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.halo,
          {
            width: visualRadius * 2,
            height: visualRadius * 2,
            borderRadius: visualRadius,
            borderColor: colors.neural.active,
          },
          haloStyle,
        ]}
      />

      <Pressable
        disabled={!interactive || !onPress}
        onPress={onPress ? () => onPress(node) : undefined}
        accessibilityRole="button"
        accessibilityLabel={node.label}
        accessibilityState={{
          selected: isLit,
          disabled: !interactive,
        }}
        style={styles.pressTarget}
      >
        <Animated.View style={nodeAnimStyle}>
          <Svg width={svgDim} height={svgDim} viewBox={`0 0 ${svgDim} ${svgDim}`}>
            {/* Solid Bauhaus physical depth slab */}
            <Circle cx={cx} cy={cy + 3.2} r={visualRadius} fill={depthFill} />

            {/* Soft pink aura when lit */}
            {isLit ? (
              <Circle
                cx={cx}
                cy={cy}
                r={visualRadius + 3.5}
                fill={colors.neural.halo}
              />
            ) : null}

            {/* Primary circular face */}
            <Circle
              cx={cx}
              cy={cy}
              r={visualRadius}
              fill={faceFill}
              stroke={borderStroke}
              strokeWidth={isLit || isError ? 2 : 1.5}
            />

            {/* Inner energy core */}
            <Circle
              cx={cx}
              cy={cy}
              r={isLit || isError ? visualRadius * 0.44 : visualRadius * 0.3}
              fill={coreFill}
            />

            {/* Crisp pale specular dot on active/recalled nodes */}
            {isLit ? (
              <Circle
                cx={cx - visualRadius * 0.14}
                cy={cy - visualRadius * 0.14}
                r={visualRadius * 0.15}
                fill="#FFF5F8"
              />
            ) : null}
          </Svg>
        </Animated.View>
      </Pressable>
    </View>
  );
});

const styles = StyleSheet.create({
  anchor: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressTarget: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: {
    position: 'absolute',
    borderWidth: 2,
    backgroundColor: 'rgba(250, 99, 148, 0.14)',
  },
});
