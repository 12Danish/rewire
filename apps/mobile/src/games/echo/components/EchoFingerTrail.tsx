import React from 'react';
import Animated, {
  SharedValue,
  useAnimatedProps,
  useReducedMotion,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { colors } from '@/theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface EchoFingerTrailProps {
  boardSize: number;
  visible: SharedValue<number>;
  anchorX: SharedValue<number>;
  anchorY: SharedValue<number>;
  tipX: SharedValue<number>;
  tipY: SharedValue<number>;
}

function buildElasticPathD(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  reducedMotion: boolean
): string {
  'worklet';
  if (reducedMotion) {
    return `M ${x0} ${y0} L ${x1} ${y1}`;
  }
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist < 2) {
    return `M ${x0} ${y0} L ${x1} ${y1}`;
  }
  const bow = Math.min(12, dist * 0.06);
  const cx = (x0 + x1) * 0.5 + (-dy / dist) * bow;
  const cy = (y0 + y1) * 0.5 + (dx / dist) * bow;
  return `M ${x0} ${y0} Q ${cx} ${cy} ${x1} ${y1}`;
}

/**
 * Living pink elastic finger trail running 100% on the Reanimated UI thread.
 * Zero React re-renders per pointer frame.
 */
export const EchoFingerTrail = React.memo(function EchoFingerTrail({
  boardSize,
  visible,
  anchorX,
  anchorY,
  tipX,
  tipY,
}: EchoFingerTrailProps) {
  const reducedMotion = Boolean(useReducedMotion());

  const haloProps = useAnimatedProps(() => {
    const v = Math.max(0, Math.min(1, visible.value));
    if (v <= 0.01) {
      return { d: 'M 0 0 L 0 0', strokeOpacity: 0 };
    }
    return {
      d: buildElasticPathD(
        anchorX.value,
        anchorY.value,
        tipX.value,
        tipY.value,
        reducedMotion
      ),
      strokeOpacity: v * 0.24,
    };
  });

  const mainProps = useAnimatedProps(() => {
    const v = Math.max(0, Math.min(1, visible.value));
    if (v <= 0.01) {
      return { d: 'M 0 0 L 0 0', strokeOpacity: 0 };
    }
    return {
      d: buildElasticPathD(
        anchorX.value,
        anchorY.value,
        tipX.value,
        tipY.value,
        reducedMotion
      ),
      strokeOpacity: v * 0.92,
    };
  });

  const coreProps = useAnimatedProps(() => {
    const v = Math.max(0, Math.min(1, visible.value));
    if (v <= 0.01) {
      return { d: 'M 0 0 L 0 0', strokeOpacity: 0 };
    }
    return {
      d: buildElasticPathD(
        anchorX.value,
        anchorY.value,
        tipX.value,
        tipY.value,
        reducedMotion
      ),
      strokeOpacity: v * 0.88,
    };
  });

  const tipOrbProps = useAnimatedProps(() => {
    const v = Math.max(0, Math.min(1, visible.value));
    return {
      cx: tipX.value,
      cy: tipY.value,
      opacity: v > 0.02 ? v * 0.92 : 0,
    };
  });

  const tipInnerProps = useAnimatedProps(() => {
    const v = Math.max(0, Math.min(1, visible.value));
    return {
      cx: tipX.value,
      cy: tipY.value,
      opacity: v > 0.02 ? v : 0,
    };
  });

  return (
    <Svg
      width={boardSize}
      height={boardSize}
      viewBox={`0 0 ${boardSize} ${boardSize}`}
    >
      <AnimatedPath
        fill="none"
        stroke={colors.neural.active}
        strokeWidth={10}
        strokeLinecap="round"
        animatedProps={haloProps}
      />
      <AnimatedPath
        fill="none"
        stroke={colors.neural.pulse}
        strokeWidth={3.8}
        strokeLinecap="round"
        animatedProps={mainProps}
      />
      <AnimatedPath
        fill="none"
        stroke="#FFF0F5"
        strokeWidth={1.4}
        strokeLinecap="round"
        animatedProps={coreProps}
      />
      <AnimatedCircle
        r={6}
        fill={colors.neural.pulse}
        animatedProps={tipOrbProps}
      />
      <AnimatedCircle
        r={2.5}
        fill="#FFFFFF"
        animatedProps={tipInnerProps}
      />
    </Svg>
  );
});
