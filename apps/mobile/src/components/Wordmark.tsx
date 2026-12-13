import React from 'react';
import { StyleProp, Text, TextStyle } from 'react-native';

import { colors, typography } from '@/theme';

interface WordmarkProps {
  size?: 'hero' | 'standard';
  style?: StyleProp<TextStyle>;
}

/**
 * Approved brand wordmark: always lowercase `rewire.` in Ink Black (#171717)
 * with mandatory full stop. Never capitalize, recolor, or add icons.
 */
export function Wordmark({ size = 'standard', style }: WordmarkProps) {
  const variant =
    size === 'hero' ? typography.wordmarkHero : typography.wordmarkStandard;

  return (
    <Text
      accessibilityRole="header"
      accessibilityLabel="rewire."
      style={[variant, { color: colors.brand.ink }, style]}
    >
      rewire.
    </Text>
  );
}
