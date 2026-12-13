import React from 'react';
import { StyleSheet, View, ViewProps } from 'react-native';

import { colors, radius, spacing } from '@/theme';

type SurfaceTone = 'surface' | 'stone' | 'cream';

interface SurfaceProps extends ViewProps {
  tone?: SurfaceTone;
  bordered?: boolean;
  padded?: boolean;
}

const bgByTone: Record<SurfaceTone, string> = {
  surface: colors.background.surface,
  stone: colors.background.secondary,
  cream: colors.background.primary,
};

export function Surface({
  tone = 'surface',
  bordered = true,
  padded = true,
  style,
  ...rest
}: SurfaceProps) {
  return (
    <View
      style={[
        styles.base,
        { backgroundColor: bgByTone[tone] },
        bordered && styles.bordered,
        padded && styles.padded,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.lg,
  },
  bordered: {
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  padded: {
    padding: spacing.lg,
  },
});
