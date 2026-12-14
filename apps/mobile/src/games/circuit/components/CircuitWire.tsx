import React from 'react';
import Animated, {
  SharedValue,
  useAnimatedProps,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { Direction, Orientation, TileKind } from '@/games/circuit/engine';
import { colors } from '@/theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);

interface CircuitWireProps {
  kind: TileKind;
  orientation: Orientation;
  size: number;
  isEnergized: boolean;
  entryDirection: Direction | null;
  flowClock: SharedValue<number>;
  reducedMotion: boolean;
}

const PULSE_CYCLE = 42;

/**
 * Determines whether the canonical SVG path should run forward (+1) or reversed (-1)
 * in tile-local coordinates so electrical pulses always travel away from the source.
 */
function getPulseSign(
  kind: TileKind,
  orientation: Orientation,
  entryDirection: Direction | null
): number {
  if (entryDirection === null) return 1;
  // Convert world entryDirection into unrotated tile-local direction
  const localEntry = ((entryDirection - orientation) % 4 + 4) % 4;
  if (kind === 'straight') {
    // Canonical path runs North (0) -> South (2)
    return localEntry === 2 ? -1 : 1;
  }
  if (kind === 'elbow') {
    // Canonical path runs North (0) -> East (1)
    return localEntry === 1 ? -1 : 1;
  }
  if (kind === 'tee') {
    // Trunk runs North (0) -> South (2); reverse when entering from South (2)
    return localEntry === 2 ? -1 : 1;
  }
  return 1;
}

function getBranchPulseSign(
  orientation: Orientation,
  entryDirection: Direction | null
): number {
  if (entryDirection === null) return 1;
  const localEntry = ((entryDirection - orientation) % 4 + 4) % 4;
  // East branch path runs center (50,50) -> East (100,50)
  return localEntry === 1 ? -1 : 1;
}

const WIRE_TRACK_INACTIVE = '#D4CEC1';
const WIRE_CORE_INACTIVE = '#B5AEA0';
const WIRE_TRACK_ACTIVE = '#D49F22';
const WIRE_FILL_ACTIVE = colors.brand.mustard;
const WIRE_CORE_ACTIVE = '#FFF0B3';
const WIRE_PULSE_ACTIVE = '#FFFDF2';

/**
 * Reusable vector wire artwork rendered in canonical unrotated tile coordinates
 * (rotated as a unit by CircuitTile's magnetic spring transform).
 *
 * Uses a single board-level Reanimated `flowClock` shared value so travelling
 * energy pulses run completely on the UI thread with zero React state updates.
 */
export const CircuitWire = React.memo(function CircuitWire({
  kind,
  orientation,
  size,
  isEnergized,
  entryDirection,
  flowClock,
  reducedMotion,
}: CircuitWireProps) {
  const mainSign = getPulseSign(kind, orientation, entryDirection);
  const branchSign = getBranchPulseSign(orientation, entryDirection);

  const mainPulseProps = useAnimatedProps(() => ({
    strokeDashoffset: -mainSign * flowClock.value * PULSE_CYCLE,
  }));

  const branchPulseProps = useAnimatedProps(() => ({
    strokeDashoffset: -branchSign * flowClock.value * PULSE_CYCLE,
  }));

  const showPulse = isEnergized && !reducedMotion;

  if (kind === 'straight') {
    const d = 'M 50 0 L 50 100';
    return (
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Path
          d={d}
          stroke={isEnergized ? WIRE_TRACK_ACTIVE : WIRE_TRACK_INACTIVE}
          strokeWidth={20}
          strokeLinecap="butt"
          fill="none"
        />
        <Path
          d={d}
          stroke={isEnergized ? WIRE_FILL_ACTIVE : WIRE_CORE_INACTIVE}
          strokeWidth={13}
          strokeLinecap="butt"
          fill="none"
        />
        {isEnergized ? (
          <Path
            d={d}
            stroke={WIRE_CORE_ACTIVE}
            strokeWidth={6}
            strokeLinecap="butt"
            fill="none"
          />
        ) : null}
        {showPulse ? (
          <AnimatedPath
            d={d}
            stroke={WIRE_PULSE_ACTIVE}
            strokeWidth={4.5}
            strokeLinecap="round"
            strokeDasharray="14 28"
            fill="none"
            animatedProps={mainPulseProps}
          />
        ) : null}
        <Circle
          cx={50}
          cy={4}
          r={5.5}
          fill={isEnergized ? WIRE_TRACK_ACTIVE : WIRE_CORE_INACTIVE}
        />
        <Circle
          cx={50}
          cy={96}
          r={5.5}
          fill={isEnergized ? WIRE_TRACK_ACTIVE : WIRE_CORE_INACTIVE}
        />
      </Svg>
    );
  }

  if (kind === 'elbow') {
    // Smooth quarter-turn arc centered at (100, 0) connecting North (50,0) to East (100,50)
    const d = 'M 50 0 A 50 50 0 0 0 100 50';
    return (
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Path
          d={d}
          stroke={isEnergized ? WIRE_TRACK_ACTIVE : WIRE_TRACK_INACTIVE}
          strokeWidth={20}
          strokeLinecap="butt"
          fill="none"
        />
        <Path
          d={d}
          stroke={isEnergized ? WIRE_FILL_ACTIVE : WIRE_CORE_INACTIVE}
          strokeWidth={13}
          strokeLinecap="butt"
          fill="none"
        />
        {isEnergized ? (
          <Path
            d={d}
            stroke={WIRE_CORE_ACTIVE}
            strokeWidth={6}
            strokeLinecap="butt"
            fill="none"
          />
        ) : null}
        {showPulse ? (
          <AnimatedPath
            d={d}
            stroke={WIRE_PULSE_ACTIVE}
            strokeWidth={4.5}
            strokeLinecap="round"
            strokeDasharray="14 28"
            fill="none"
            animatedProps={mainPulseProps}
          />
        ) : null}
        <Circle
          cx={50}
          cy={4}
          r={5.5}
          fill={isEnergized ? WIRE_TRACK_ACTIVE : WIRE_CORE_INACTIVE}
        />
        <Circle
          cx={96}
          cy={50}
          r={5.5}
          fill={isEnergized ? WIRE_TRACK_ACTIVE : WIRE_CORE_INACTIVE}
        />
      </Svg>
    );
  }

  if (kind === 'tee') {
    const trunk = 'M 50 0 L 50 100';
    const branch = 'M 50 50 L 100 50';
    return (
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Path
          d={trunk}
          stroke={isEnergized ? WIRE_TRACK_ACTIVE : WIRE_TRACK_INACTIVE}
          strokeWidth={20}
          strokeLinecap="butt"
          fill="none"
        />
        <Path
          d={branch}
          stroke={isEnergized ? WIRE_TRACK_ACTIVE : WIRE_TRACK_INACTIVE}
          strokeWidth={20}
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d={trunk}
          stroke={isEnergized ? WIRE_FILL_ACTIVE : WIRE_CORE_INACTIVE}
          strokeWidth={13}
          strokeLinecap="butt"
          fill="none"
        />
        <Path
          d={branch}
          stroke={isEnergized ? WIRE_FILL_ACTIVE : WIRE_CORE_INACTIVE}
          strokeWidth={13}
          strokeLinecap="round"
          fill="none"
        />
        {isEnergized ? (
          <>
            <Path
              d={trunk}
              stroke={WIRE_CORE_ACTIVE}
              strokeWidth={6}
              strokeLinecap="butt"
              fill="none"
            />
            <Path
              d={branch}
              stroke={WIRE_CORE_ACTIVE}
              strokeWidth={6}
              strokeLinecap="round"
              fill="none"
            />
          </>
        ) : null}
        {showPulse ? (
          <>
            <AnimatedPath
              d={trunk}
              stroke={WIRE_PULSE_ACTIVE}
              strokeWidth={4.5}
              strokeLinecap="round"
              strokeDasharray="14 28"
              fill="none"
              animatedProps={mainPulseProps}
            />
            <AnimatedPath
              d={branch}
              stroke={WIRE_PULSE_ACTIVE}
              strokeWidth={4.5}
              strokeLinecap="round"
              strokeDasharray="14 28"
              fill="none"
              animatedProps={branchPulseProps}
            />
          </>
        ) : null}
        {/* Central junction hub */}
        <Circle
          cx={50}
          cy={50}
          r={10.5}
          fill={isEnergized ? WIRE_FILL_ACTIVE : WIRE_CORE_INACTIVE}
          stroke={isEnergized ? WIRE_TRACK_ACTIVE : WIRE_TRACK_INACTIVE}
          strokeWidth={3}
        />
        {isEnergized ? (
          <Circle cx={50} cy={50} r={4} fill={WIRE_PULSE_ACTIVE} />
        ) : null}
        <Circle
          cx={50}
          cy={4}
          r={5.5}
          fill={isEnergized ? WIRE_TRACK_ACTIVE : WIRE_CORE_INACTIVE}
        />
        <Circle
          cx={50}
          cy={96}
          r={5.5}
          fill={isEnergized ? WIRE_TRACK_ACTIVE : WIRE_CORE_INACTIVE}
        />
        <Circle
          cx={96}
          cy={50}
          r={5.5}
          fill={isEnergized ? WIRE_TRACK_ACTIVE : WIRE_CORE_INACTIVE}
        />
      </Svg>
    );
  }

  return null;
});
