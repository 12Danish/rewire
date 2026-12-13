export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  '2xl': 32,
  '3xl': 40,
  '4xl': 48,
  '5xl': 64,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  full: 9999,
} as const;

export const layout = {
  screenPaddingX: spacing.xl,
  compactPaddingX: spacing.base,
  minTouchTarget: 48,
  buttonMinHeight: 52,
} as const;
