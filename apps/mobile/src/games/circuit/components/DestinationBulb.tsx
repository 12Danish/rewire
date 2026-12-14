import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import { colors } from '@/theme';

interface DestinationBulbProps {
  size: number;
  isLit: boolean;
  reducedMotion: boolean;
}

/**
 * Fixed destination light bulb occupying tile (3,3) with North input terminal.
 * Transitions from muted off-state glass to warm golden glow, illuminated filament,
 * expanding halo, geometric Bauhaus rays, and celebratory spring settle.
 */
export const DestinationBulb = React.memo(function DestinationBulb({
  size,
  isLit,
  reducedMotion,
}: DestinationBulbProps) {
  const scale = useSharedValue(1);
  const glowOpacity = useSharedValue(isLit ? 1 : 0);
  const glowScale = useSharedValue(isLit ? 1 : 0.65);

  useEffect(() => {
    if (!isLit) {
      scale.value = 1;
      glowOpacity.value = 0;
      glowScale.value = 0.65;
      return;
    }

    if (reducedMotion) {
      scale.value = 1;
      glowOpacity.value = 1;
      glowScale.value = 1;
      return;
    }

    scale.value = withSequence(
      withTiming(0.92, { duration: 70 }),
      withSpring(1.14, { damping: 9, stiffness: 260, mass: 0.7 }),
      withSpring(1.0, { damping: 13, stiffness: 220 })
    );
    glowOpacity.value = withTiming(1, {
      duration: 280,
      easing: Easing.out(Easing.cubic),
    });
    glowScale.value = withSpring(1.08, { damping: 12, stiffness: 160 });
  }, [isLit, reducedMotion, scale, glowOpacity, glowScale]);

  const bulbAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const haloAnimStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value * 0.42,
    transform: [{ scale: glowScale.value }],
  }));

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.glowHalo,
          {
            width: Math.round(size * 0.88),
            height: Math.round(size * 0.88),
            borderRadius: Math.round(size * 0.44),
          },
          haloAnimStyle,
        ]}
      />

      <Animated.View style={bulbAnimStyle}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          {/* Incoming North wire stub */}
          <Path
            d="M 50 0 L 50 26"
            stroke={isLit ? '#D49F22' : '#D4CEC1'}
            strokeWidth={18}
            strokeLinecap="butt"
          />
          <Path
            d="M 50 0 L 50 26"
            stroke={isLit ? colors.brand.mustard : '#B5AEA0'}
            strokeWidth={12}
            strokeLinecap="butt"
          />
          {isLit ? (
            <Path
              d="M 50 0 L 50 26"
              stroke="#FFF0B3"
              strokeWidth={5}
              strokeLinecap="butt"
            />
          ) : null}
          <Circle
            cx={50}
            cy={4}
            r={5.2}
            fill={isLit ? '#D49F22' : '#B5AEA0'}
          />

          {/* Short geometric Bauhaus light rays when illuminated */}
          {isLit ? (
            <>
              <Line
                x1={16}
                y1={56}
                x2={9}
                y2={56}
                stroke={colors.brand.mustard}
                strokeWidth={3.6}
                strokeLinecap="round"
              />
              <Line
                x1={84}
                y1={56}
                x2={91}
                y2={56}
                stroke={colors.brand.mustard}
                strokeWidth={3.6}
                strokeLinecap="round"
              />
              <Line
                x1={24}
                y1={79}
                x2={17}
                y2={86}
                stroke={colors.brand.mustard}
                strokeWidth={3.6}
                strokeLinecap="round"
              />
              <Line
                x1={76}
                y1={79}
                x2={83}
                y2={86}
                stroke={colors.brand.mustard}
                strokeWidth={3.6}
                strokeLinecap="round"
              />
              <Line
                x1={50}
                y1={87}
                x2={50}
                y2={94}
                stroke={colors.brand.mustard}
                strokeWidth={3.6}
                strokeLinecap="round"
              />
            </>
          ) : null}

          {/* Metallic screw base connected to top North port */}
          <Rect
            x={39}
            y={22}
            width={22}
            height={13}
            rx={4}
            fill={isLit ? '#766F63' : '#968F82'}
            stroke={colors.brand.ink}
            strokeWidth={2}
          />
          <Line
            x1={42}
            y1={27}
            x2={58}
            y2={27}
            stroke="#E5DFD2"
            strokeWidth={1.8}
            strokeLinecap="round"
          />
          <Line
            x1={42}
            y1={31}
            x2={58}
            y2={31}
            stroke="#E5DFD2"
            strokeWidth={1.8}
            strokeLinecap="round"
          />

          {/* Bulb glass globe hanging down cleanly from the North socket */}
          <Path
            d="M 41 35 C 31 39 27 49 27 57 C 27 70 37.3 80 50 80 C 62.7 80 73 70 73 57 C 73 49 69 39 59 35 Z"
            fill={isLit ? '#FFE27A' : '#E7E1D5'}
            stroke={isLit ? '#A6750B' : '#8E877A'}
            strokeWidth={3}
            strokeLinejoin="round"
          />

          {/* Inner warm radial highlight when lit */}
          {isLit ? (
            <Circle cx={50} cy={57} r={14} fill="#FFF7D1" opacity={0.85} />
          ) : null}

          {/* Visible filament */}
          <Path
            d="M 45 36 L 45 53 L 48 56 L 50 52 L 52 56 L 55 53 L 55 36"
            fill="none"
            stroke={isLit ? '#D94A38' : '#9F988B'}
            strokeWidth={isLit ? 2.8 : 2.1}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Subtle glass reflection arc */}
          <Path
            d="M 35 55 C 35 63 39 69 44 71"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={2.6}
            strokeLinecap="round"
            opacity={isLit ? 0.9 : 0.55}
          />
        </Svg>
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  glowHalo: {
    position: 'absolute',
    backgroundColor: colors.brand.mustard,
  },
});
