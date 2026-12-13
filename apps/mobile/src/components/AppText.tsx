import React from 'react';
import { Text, TextProps } from 'react-native';

import { colors, typography, TypographyVariant } from '@/theme';

type TextTone = 'primary' | 'secondary' | 'muted' | 'inverse' | 'cobalt' | 'success' | 'error';

interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  tone?: TextTone;
}

const toneColorMap: Record<TextTone, string> = {
  primary: colors.text.primary,
  secondary: colors.text.secondary,
  muted: colors.text.muted,
  inverse: colors.text.inverse,
  cobalt: colors.brand.cobalt,
  success: colors.feedback.success,
  error: colors.feedback.error,
};

export function AppText({
  variant = 'body',
  tone = 'primary',
  style,
  ...rest
}: AppTextProps) {
  return (
    <Text
      style={[typography[variant], { color: toneColorMap[tone] }, style]}
      {...rest}
    />
  );
}
