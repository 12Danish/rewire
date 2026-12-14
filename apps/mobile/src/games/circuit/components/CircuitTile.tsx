import React, { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Direction, Orientation, TileKind } from '@/games/circuit/engine';
import { colors } from '@/theme';

import { CircuitWire } from './CircuitWire';
import { DestinationBulb } from './DestinationBulb';
import { PowerSource } from './PowerSource';

interface CircuitTileProps {
  row: number;
  col: number;
  kind: TileKind;
  orientation: Orientation;
  fixed: boolean;
  tileSize: number;
  isEnergized: boolean;
  entryDirection: Direction | null;
  isTutorialTarget: boolean;
  interactive: boolean;
  resetToken: number;
  flowClock: SharedValue<number>;
  reducedMotion: boolean;
  onPressTile: (row: number, col: number, fixed: boolean) => void;
}

const KIND_LABELS: Record<TileKind, string> = {
  source: 'Power source',
  bulb: 'Destination light bulb',
  straight: 'Straight wire',
  elbow: 'Curved elbow wire',
  tee: 'T-junction wire',
};

const DEPTH_HEIGHT = 4;

/**
 * Tactile physical Bauhaus circuit tile.
 * Keeps a monotonic cumulative `rotationDeg` Reanimated shared value so rapid
 * clockwise multi-taps smoothly spring forward (+90, +180, +270...) without
 * backward wrap-around glitches or animation-driven logical state races.
 */
export const CircuitTile = React.memo(function CircuitTile({
  row,
  col,
  kind,
  orientation,
  fixed,
  tileSize,
  isEnergized,
  entryDirection,
  isTutorialTarget,
  interactive,
  resetToken,
  flowClock,
  reducedMotion,
  onPressTile,
}: CircuitTileProps) {
  const prevOrientationRef = useRef<Orientation>(orientation);
  const prevResetRef = useRef<number>(resetToken);
  const cumulativeDegRef = useRef<number>(orientation * 90);

  const rotationDeg = useSharedValue(orientation * 90);
  const pressScale = useSharedValue(1);
  const shakeX = useSharedValue(0);

  useEffect(() => {
    if (prevResetRef.current !== resetToken) {
      prevResetRef.current = resetToken;
      prevOrientationRef.current = orientation;
      cumulativeDegRef.current = orientation * 90;
      rotationDeg.value = orientation * 90;
      return;
    }

    if (prevOrientationRef.current !== orientation) {
      const prev = prevOrientationRef.current;
      const stepDelta = ((orientation - prev) % 4 + 4) % 4;
      prevOrientationRef.current = orientation;
      cumulativeDegRef.current += stepDelta * 90;

      if (reducedMotion) {
        rotationDeg.value = cumulativeDegRef.current;
      } else {
        // Snappy mechanical magnetic snap (~165ms settle)
        rotationDeg.value = withSpring(cumulativeDegRef.current, {
          damping: 16,
          stiffness: 360,
          mass: 0.52,
        });
      }
    }
  }, [orientation, resetToken, reducedMotion, rotationDeg]);

  const handlePress = () => {
    if (!interactive) return;

    if (fixed) {
      if (!reducedMotion) {
        shakeX.value = withSequence(
          withTiming(-3, { duration: 45 }),
          withTiming(3, { duration: 55 }),
          withTiming(0, { duration: 50 })
        );
      }
      onPressTile(row, col, true);
      return;
    }

    if (!reducedMotion) {
      pressScale.value = withSequence(
        withTiming(0.93, { duration: 50 }),
        withSpring(1, { damping: 14, stiffness: 320, mass: 0.55 })
      );
    }
    onPressTile(row, col, false);
  };

  const tileMotionStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }, { scale: pressScale.value }],
  }));

  const wireRotateStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotationDeg.value}deg` }],
  }));

  const faceBg =
    kind === 'source'
      ? '#EEF2FD'
      : isEnergized
        ? '#FBF4DF'
        : colors.background.surface;

  const faceBorder =
    isTutorialTarget
      ? colors.brand.cobalt
      : kind === 'source'
        ? '#BCC8F2'
        : isEnergized
          ? '#DFBF64'
          : colors.border.default;

  const depthColor =
    isTutorialTarget
      ? '#1E31A8'
      : kind === 'source'
        ? '#AEBCEB'
        : isEnergized
          ? '#D4AF47'
          : '#D5CFC2';

  const a11yLabel = `Row ${row + 1}, Column ${col + 1}, ${KIND_LABELS[kind]}, ${
    orientation * 90
  } degrees, ${isEnergized ? 'powered' : 'unpowered'}, ${
    fixed ? 'fixed terminal' : 'tap to rotate clockwise'
  }`;

  return (
    <Pressable
      onPress={handlePress}
      disabled={!interactive}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
      style={{
        width: tileSize,
        height: tileSize + DEPTH_HEIGHT,
      }}
    >
      <Animated.View style={[styles.outer, tileMotionStyle]}>
        {/* Solid Bauhaus physical bottom depth slab */}
        <View
          style={[
            styles.depthLayer,
            {
              width: tileSize,
              height: tileSize,
              top: DEPTH_HEIGHT,
              backgroundColor: depthColor,
            },
          ]}
        />

        {/* Raised physical square face */}
        <View
          style={[
            styles.face,
            {
              width: tileSize,
              height: tileSize,
              backgroundColor: faceBg,
              borderColor: faceBorder,
              borderWidth: isTutorialTarget ? 2.2 : 1.3,
            },
          ]}
        >
          {kind === 'source' ? (
            <PowerSource
              size={tileSize}
              flowClock={flowClock}
              reducedMotion={reducedMotion}
            />
          ) : kind === 'bulb' ? (
            <DestinationBulb
              size={tileSize}
              isLit={isEnergized}
              reducedMotion={reducedMotion}
            />
          ) : (
            <Animated.View
              style={[
                styles.wireHolder,
                { width: tileSize, height: tileSize },
                wireRotateStyle,
              ]}
            >
              <CircuitWire
                kind={kind}
                orientation={orientation}
                size={tileSize}
                isEnergized={isEnergized}
                entryDirection={entryDirection}
                flowClock={flowClock}
                reducedMotion={reducedMotion}
              />
            </Animated.View>
          )}
        </View>
      </Animated.View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  outer: {
    position: 'relative',
  },
  depthLayer: {
    position: 'absolute',
    left: 0,
    borderRadius: 14,
  },
  face: {
    borderRadius: 14,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  wireHolder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
