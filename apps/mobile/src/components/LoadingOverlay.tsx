import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/theme';
import { AppText } from './AppText';

interface LoadingOverlayProps {
  label: string;
}

/** Covers the screen while the app waits for the server, so nothing looks frozen. */
export function LoadingOverlay({ label }: LoadingOverlayProps) {
  return (
    <View
      style={styles.overlay}
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityLiveRegion="polite"
      accessibilityViewIsModal
    >
      <ActivityIndicator size="large" color={colors.brand.cobalt} />
      <AppText variant="cardHeading" style={styles.label}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.base,
    paddingHorizontal: spacing.xl,
    backgroundColor: 'rgba(245, 240, 230, 0.94)',
  },
  label: {
    textAlign: 'center',
  },
});
