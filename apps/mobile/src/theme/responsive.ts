import { useMemo } from 'react';
import { StyleProp, ViewStyle, useWindowDimensions } from 'react-native';

import { spacing } from './spacing';

export const BREAKPOINTS = {
  /** Compact narrow phones (e.g. 360x640, iPhone SE 375x667) */
  compactWidth: 375,
  compactHeight: 700,
  /** Large phones (e.g. iPhone Pro Max 430x932, Pixel XL) */
  largePhoneWidth: 420,
  /** Medium tablets & iPad Mini (744-819px) */
  tabletWidth: 600,
  /** Full-size iPads & large tablets (820px+, iPad Air 820x1180, iPad Pro 1024x1366) */
  largeTabletWidth: 820,
} as const;

export interface ResponsiveMetrics {
  width: number;
  height: number;
  /** Narrow width (< 375px, e.g. 360px small Android) */
  isSmallWidth: boolean;
  /** Short viewport (< 700px tall, e.g. iPhone SE 375x667) */
  isShortHeight: boolean;
  /** Compact phone: either narrow width or short height */
  isCompactPhone: boolean;
  /** Tablet / iPad portrait (>= 600px wide) */
  isTablet: boolean;
  /** Large tablet / iPad Air & Pro (>= 820px wide) */
  isLargeTablet: boolean;
  /** Adaptive outer horizontal screen padding */
  screenPaddingX: number;
  /** Centered column max width for forms, auth, onboarding, paywall, celebrations */
  formMaxWidth: number | undefined;
  /** Centered column max width for Stats dashboard & Journey banners */
  dashboardMaxWidth: number | undefined;
  /** Centered max width for game HUD/header framing */
  gameMaxWidth: number | undefined;
  /** Centered max width for bottom sheets & modal cards on tablets */
  sheetMaxWidth: number | undefined;
  /** Reusable centered container style for readable editorial columns on tablets */
  formColumnStyle: StyleProp<ViewStyle>;
  /** Reusable centered container style for dashboard/banner widths on tablets */
  dashboardColumnStyle: StyleProp<ViewStyle>;
  /** Reusable centered container style for game framing on tablets */
  gameColumnStyle: StyleProp<ViewStyle>;
  /** Reusable bottom sheet width/centering style on tablets */
  sheetContainerStyle: StyleProp<ViewStyle>;
}

/**
 * Pure computation helper so tests and non-hook layouts can reuse exact breakpoint math.
 */
export function computeResponsiveMetrics(
  width: number,
  height: number
): ResponsiveMetrics {
  const isSmallWidth = width < BREAKPOINTS.compactWidth;
  const isShortHeight = height < BREAKPOINTS.compactHeight;
  const isCompactPhone = isSmallWidth || isShortHeight;
  const isTablet = width >= BREAKPOINTS.tabletWidth;
  const isLargeTablet = width >= BREAKPOINTS.largeTabletWidth;

  const screenPaddingX = isLargeTablet
    ? spacing['3xl']
    : isTablet
      ? spacing['2xl']
      : isSmallWidth
        ? spacing.base
        : spacing.xl;

  const formMaxWidth = isTablet ? 560 : undefined;
  const dashboardMaxWidth = isLargeTablet ? 780 : isTablet ? 680 : undefined;
  const gameMaxWidth = isTablet ? 620 : undefined;
  const sheetMaxWidth = isTablet ? 560 : undefined;

  const formColumnStyle: ViewStyle = formMaxWidth
    ? { width: '100%', maxWidth: formMaxWidth, alignSelf: 'center' }
    : { width: '100%' };

  const dashboardColumnStyle: ViewStyle = dashboardMaxWidth
    ? { width: '100%', maxWidth: dashboardMaxWidth, alignSelf: 'center' }
    : { width: '100%' };

  const gameColumnStyle: ViewStyle = gameMaxWidth
    ? { width: '100%', maxWidth: gameMaxWidth, alignSelf: 'center' }
    : { width: '100%' };

  const sheetContainerStyle: ViewStyle = sheetMaxWidth
    ? { width: '100%', maxWidth: sheetMaxWidth, alignSelf: 'center' }
    : { width: '100%' };

  return {
    width,
    height,
    isSmallWidth,
    isShortHeight,
    isCompactPhone,
    isTablet,
    isLargeTablet,
    screenPaddingX,
    formMaxWidth,
    dashboardMaxWidth,
    gameMaxWidth,
    sheetMaxWidth,
    formColumnStyle,
    dashboardColumnStyle,
    gameColumnStyle,
    sheetContainerStyle,
  };
}

/**
 * Live responsive metrics hook backed by `useWindowDimensions`.
 * Keeps phones full-bleed with zero overflow and gives tablets/iPads balanced,
 * edge-to-edge backgrounds with tailored editorial proportions.
 */
export function useResponsiveLayout(): ResponsiveMetrics {
  const { width, height } = useWindowDimensions();
  return useMemo(() => computeResponsiveMetrics(width, height), [width, height]);
}
