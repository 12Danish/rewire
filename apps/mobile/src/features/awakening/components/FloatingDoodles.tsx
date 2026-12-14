import React, { useEffect } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  SharedValue,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Line,
  Path,
  Polygon,
  Text as SvgText,
} from 'react-native-svg';

import { colors } from '@/theme';

type DoodleKind =
  | 'flask'
  | 'pi'
  | 'atom'
  | 'bulb'
  | 'question'
  | 'spiral'
  | 'bauhaus'
  | 'star'
  | 'pencil'
  | 'infinity'
  | 'neuron'
  | 'sigma';

interface DoodleSpec {
  id: number;
  kind: DoodleKind;
  nx: number;
  ny: number;
  size: number;
  color: string;
  opacity: number;
  ampX: number;
  ampY: number;
  ampRot: number;
  freqMul: number;
  phaseOffset: number;
  baseRot: number;
}

const DOODLE_KINDS: DoodleKind[] = [
  'flask',
  'pi',
  'atom',
  'bulb',
  'question',
  'spiral',
  'bauhaus',
  'star',
  'pencil',
  'infinity',
  'neuron',
  'sigma',
];

const DOODLE_COLORS = [
  colors.brand.ink,
  colors.brand.cobalt,
  colors.brand.mustard,
  colors.brand.vermilion,
];

function halton(index: number, base: number): number {
  let result = 0;
  let f = 1 / base;
  let i = index;
  while (i > 0) {
    result += f * (i % base);
    i = Math.floor(i / base);
    f /= base;
  }
  return result;
}

function buildDoodleSpecs(count = 30): DoodleSpec[] {
  const specs: DoodleSpec[] = [];

  for (let i = 1; i <= count; i += 1) {
    let nx = 0.07 + halton(i + 2, 2) * 0.86;
    let ny = 0.08 + halton(i + 3, 3) * 0.84;

    // Push doodles out of the central editorial question zone for crisp readability
    const dx = nx - 0.5;
    const dy = ny - 0.48;
    const normDist = Math.sqrt((dx / 0.37) ** 2 + (dy / 0.18) ** 2);
    if (normDist < 1.0) {
      const push = normDist > 0.01 ? 1.08 / normDist : 1.2;
      nx = Math.min(0.93, Math.max(0.07, 0.5 + dx * push));
      ny = Math.min(0.91, Math.max(0.08, 0.48 + dy * push));
    }

    const kind = DOODLE_KINDS[(i - 1) % DOODLE_KINDS.length];
    const color = DOODLE_COLORS[(i * 3) % DOODLE_COLORS.length];
    const baseOpacity = color === colors.brand.mustard ? 0.24 : 0.16;

    specs.push({
      id: i,
      kind,
      nx,
      ny,
      size: 22 + ((i * 5) % 10),
      color,
      opacity: baseOpacity + ((i % 3) * 0.025),
      ampX: 5 + (i % 5) * 1.4,
      ampY: 7 + (i % 4) * 2.1,
      ampRot: 5 + (i % 4) * 2,
      freqMul: (i % 3) + 1,
      phaseOffset: (i * 1.37) % (Math.PI * 2),
      baseRot: ((i * 29) % 36) - 18,
    });
  }

  return specs;
}

const DOODLE_SPECS = buildDoodleSpecs(30);

function DoodleGlyph({
  kind,
  color,
  size,
}: {
  kind: DoodleKind;
  color: string;
  size: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {kind === 'flask' ? (
        <>
          <Path
            d="M9 3h6M10 3v5l-5 9.5A1.5 1.5 0 0 0 6.3 20h11.4a1.5 1.5 0 0 0 1.3-2.5L14 8V3"
            stroke={color}
            strokeWidth={1.7}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Line x1={7.5} y1={15} x2={16.5} y2={15} stroke={color} strokeWidth={1.4} />
        </>
      ) : kind === 'pi' ? (
        <Path
          d="M5 7h14M9 7v11M15 7v8c0 1.8.8 2.5 2 2.5"
          stroke={color}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
      ) : kind === 'atom' ? (
        <>
          <Circle cx={12} cy={12} r={2} fill={color} />
          <Path
            d="M4.5 12c0-2.8 3.4-5 7.5-5s7.5 2.2 7.5 5-3.4 5-7.5 5-7.5-2.2-7.5-5Z"
            stroke={color}
            strokeWidth={1.5}
          />
          <Path
            d="M8.3 5.5c2.4-1.4 6 .7 8 4.7s1.7 8.4-.7 9.8-6-.7-8-4.7-1.7-8.4.7-9.8Z"
            stroke={color}
            strokeWidth={1.4}
          />
        </>
      ) : kind === 'bulb' ? (
        <>
          <Path
            d="M9 17h6M10 20h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3Z"
            stroke={color}
            strokeWidth={1.7}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : kind === 'question' ? (
        <>
          <Path
            d="M9 9a3.2 3.2 0 0 1 6.2 1c0 2-3.2 2.4-3.2 4.5"
            stroke={color}
            strokeWidth={1.9}
            strokeLinecap="round"
          />
          <Circle cx={12} cy={18.5} r={1.2} fill={color} />
        </>
      ) : kind === 'spiral' ? (
        <Path
          d="M12 12a1 1 0 0 1 1 1 2 2 0 0 1-2 2 3.5 3.5 0 0 1-3.5-3.5A5 5 0 0 1 12.5 6.5 6.8 6.8 0 0 1 19 13.5 8.5 8.5 0 0 1 10.5 21"
          stroke={color}
          strokeWidth={1.7}
          strokeLinecap="round"
        />
      ) : kind === 'bauhaus' ? (
        <>
          <Circle cx={9} cy={14} r={5} stroke={color} strokeWidth={1.7} />
          <Polygon points="14,5 20,17 8,17" stroke={color} strokeWidth={1.6} />
        </>
      ) : kind === 'star' ? (
        <Path
          d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3Z"
          stroke={color}
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
      ) : kind === 'pencil' ? (
        <Path
          d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5Z"
          stroke={color}
          strokeWidth={1.7}
          strokeLinejoin="round"
        />
      ) : kind === 'infinity' ? (
        <Path
          d="M7.5 15.5a3.5 3.5 0 1 1 0-7c2.4 0 4.5 3.5 4.5 3.5s2.1 3.5 4.5 3.5a3.5 3.5 0 1 0 0-7c-2.4 0-4.5 3.5-4.5 3.5s-2.1 3.5-4.5 3.5Z"
          stroke={color}
          strokeWidth={1.7}
          strokeLinecap="round"
        />
      ) : kind === 'neuron' ? (
        <>
          <Circle cx={12} cy={12} r={2.6} stroke={color} strokeWidth={1.6} />
          <Line x1={12} y1={9.4} x2={12} y2={4} stroke={color} strokeWidth={1.5} />
          <Line x1={14.2} y1={13.4} x2={19} y2={17} stroke={color} strokeWidth={1.5} />
          <Line x1={9.8} y1={13.4} x2={5} y2={17} stroke={color} strokeWidth={1.5} />
          <Circle cx={12} cy={3.5} r={1.2} fill={color} />
          <Circle cx={19.5} cy={17.5} r={1.2} fill={color} />
          <Circle cx={4.5} cy={17.5} r={1.2} fill={color} />
        </>
      ) : (
        <SvgText
          x={6}
          y={18}
          fill={color}
          fontSize={16}
          fontWeight="700"
        >
          ∑
        </SvgText>
      )}
    </Svg>
  );
}

function DoodleItem({
  spec,
  screenWidth,
  screenHeight,
  driftPhase,
  reducedMotion,
}: {
  spec: DoodleSpec;
  screenWidth: number;
  screenHeight: number;
  driftPhase: SharedValue<number>;
  reducedMotion: boolean;
}) {
  const animStyle = useAnimatedStyle(() => {
    if (reducedMotion) {
      return {
        transform: [{ rotate: `${spec.baseRot}deg` }],
      };
    }

    const theta = driftPhase.value * spec.freqMul + spec.phaseOffset;
    const tx = Math.sin(theta) * spec.ampX;
    const ty = Math.cos(theta * 0.85 + 0.6) * spec.ampY;
    const rot = spec.baseRot + Math.sin(theta * 0.7) * spec.ampRot;

    return {
      transform: [
        { translateX: tx },
        { translateY: ty },
        { rotate: `${rot}deg` },
      ],
    };
  });

  const left = spec.nx * screenWidth - spec.size / 2;
  const top = spec.ny * screenHeight - spec.size / 2;

  return (
    <Animated.View
      style={[
        styles.doodleItem,
        {
          left,
          top,
          opacity: spec.opacity,
        },
        animStyle,
      ]}
    >
      <DoodleGlyph kind={spec.kind} color={spec.color} size={spec.size} />
    </Animated.View>
  );
}

interface FloatingDoodlesProps {
  active: boolean;
  reducedMotion: boolean;
}

export function FloatingDoodles({
  active,
  reducedMotion,
}: FloatingDoodlesProps) {
  const { width, height } = useWindowDimensions();
  const driftPhase = useSharedValue(0);

  useEffect(() => {
    if (!active || reducedMotion) {
      cancelAnimation(driftPhase);
      return;
    }

    driftPhase.value = 0;
    driftPhase.value = withRepeat(
      withTiming(Math.PI * 2, {
        duration: 7200,
        easing: Easing.linear,
      }),
      -1,
      false
    );

    return () => {
      cancelAnimation(driftPhase);
    };
  }, [active, reducedMotion, driftPhase]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {DOODLE_SPECS.map((spec) => (
        <DoodleItem
          key={spec.id}
          spec={spec}
          screenWidth={width}
          screenHeight={height}
          driftPhase={driftPhase}
          reducedMotion={reducedMotion}
        />
      ))}
    </View>
  );
}
const styles = StyleSheet.create({
  doodleItem: {
    position: 'absolute',
  },
});
