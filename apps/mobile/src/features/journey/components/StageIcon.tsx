import React from 'react';
import {
  Crown,
  GitBranch,
  Layers,
  Scale,
  Zap,
} from 'lucide-react-native';
import Svg, { Circle, Path } from 'react-native-svg';

interface StageIconProps {
  stageNumber: number;
  color: string;
  size?: number;
  strokeWidth?: number;
  isMilestone?: boolean;
}

function EchoConstellationGlyph({
  color,
  size,
  strokeWidth,
}: {
  color: string;
  size: number;
  strokeWidth: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5.5 16.5 L10 9 L15 14 L19 6.5"
        stroke={color}
        strokeWidth={strokeWidth * 0.88}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={5.5} cy={16.5} r={2.4} fill={color} />
      <Circle cx={10} cy={9} r={2.4} fill={color} />
      <Circle cx={15} cy={14} r={2.4} fill={color} />
      <Circle cx={19} cy={6.5} r={2.4} fill={color} />
    </Svg>
  );
}

export function StageIcon({
  stageNumber,
  color,
  size = 24,
  strokeWidth = 2.4,
  isMilestone = false,
}: StageIconProps) {
  if (isMilestone || stageNumber === 5) {
    return isMilestone ? (
      <Crown size={size} color={color} strokeWidth={strokeWidth} />
    ) : (
      <GitBranch size={size} color={color} strokeWidth={strokeWidth} />
    );
  }

  switch (stageNumber) {
    case 1:
      return <Zap size={size} color={color} strokeWidth={strokeWidth} />;
    case 2:
      return (
        <EchoConstellationGlyph
          color={color}
          size={size}
          strokeWidth={strokeWidth}
        />
      );
    case 3:
      return <Layers size={size} color={color} strokeWidth={strokeWidth} />;
    case 4:
      return <Scale size={size} color={color} strokeWidth={strokeWidth} />;
    default:
      return <GitBranch size={size} color={color} strokeWidth={strokeWidth} />;
  }
}
