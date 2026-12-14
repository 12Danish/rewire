import React from 'react';
import {
  Crown,
  GitBranch,
  Layers,
  LayoutGrid,
  Scale,
  Zap,
} from 'lucide-react-native';

interface StageIconProps {
  stageNumber: number;
  color: string;
  size?: number;
  strokeWidth?: number;
  isMilestone?: boolean;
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
      return <LayoutGrid size={size} color={color} strokeWidth={strokeWidth} />;
    case 3:
      return <Layers size={size} color={color} strokeWidth={strokeWidth} />;
    case 4:
      return <Scale size={size} color={color} strokeWidth={strokeWidth} />;
    default:
      return <GitBranch size={size} color={color} strokeWidth={strokeWidth} />;
  }
}
