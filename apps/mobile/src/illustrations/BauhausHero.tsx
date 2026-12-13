import React from 'react';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';

import { colors } from '@/theme';

interface BauhausHeroProps {
  width?: number;
  height?: number;
}

/**
 * Approved Bauhaus hero composition:
 * - Warm Stone organic capsule backdrop
 * - Cobalt Blue circle with concentric Warm Cream rings (Focus)
 * - Mustard Yellow circle with parallel Warm Cream vertical lines (Structured Logic)
 * - Vermilion Red circle with twin Warm Cream sine waves (Creativity)
 */
export function BauhausHero({ width = 310, height = 270 }: BauhausHeroProps) {
  const verticalLines = [174, 188, 202, 216, 230, 244, 258];

  return (
    <Svg
      width={width}
      height={height}
      viewBox="0 0 320 280"
      accessibilityLabel="Geometric Bauhaus illustration representing focus, logic, and creativity"
    >
      {/* Warm Stone Backdrop */}
      <Rect
        x={22}
        y={26}
        width={276}
        height={224}
        rx={112}
        fill={colors.brand.stone}
      />

      {/* Cobalt Blue Circle (Left) */}
      <Circle cx={108} cy={126} r={80} fill={colors.brand.cobalt} />

      {/* Mustard Yellow Circle (Right) */}
      <Circle cx={210} cy={126} r={80} fill={colors.brand.mustard} />

      {/* Vermilion Red Circle (Bottom Center) */}
      <Circle cx={158} cy={176} r={76} fill={colors.brand.vermilion} />

      {/* Concentric Cream Rings inside Cobalt Circle */}
      <G stroke={colors.brand.cream} strokeWidth={3.2} fill="none">
        <Circle cx={108} cy={126} r={20} />
        <Circle cx={108} cy={126} r={34} />
        <Circle cx={108} cy={126} r={48} />
        <Circle cx={108} cy={126} r={62} />
        <Circle cx={108} cy={126} r={74} />
      </G>

      {/* Parallel Vertical Cream Lines inside Mustard Circle */}
      <G stroke={colors.brand.cream} strokeWidth={3.2} strokeLinecap="butt">
        {verticalLines.map((x) => (
          <Line key={x} x1={x} y1={66} x2={x} y2={182} />
        ))}
      </G>

      {/* Twin Cream Sine Waves inside Vermilion Circle */}
      <G
        stroke={colors.brand.cream}
        strokeWidth={3.4}
        fill="none"
        strokeLinecap="round"
      >
        <Path d="M 118 168 C 132 138, 150 138, 160 168 C 170 198, 188 198, 200 168" />
        <Path d="M 118 184 C 132 154, 150 154, 160 184 C 170 214, 188 214, 200 184" />
      </G>
    </Svg>
  );
}
