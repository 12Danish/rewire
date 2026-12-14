import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Compass, Eye } from 'lucide-react-native';

import { AppText } from '@/components';
import { colors, radius, spacing } from '@/theme';
import { SignalMode } from './types';

interface SignalColorBlindToggleProps {
  mode: SignalMode;
  onToggle: (nextMode: SignalMode) => void;
  disabled?: boolean;
}

export function SignalColorBlindToggle({
  mode,
  onToggle,
  disabled = false,
}: SignalColorBlindToggleProps) {
  const isSymbol = mode === 'symbol';
  const nextMode: SignalMode = isSymbol ? 'color' : 'symbol';

  return (
    <Pressable
      onPress={() => onToggle(nextMode)}
      disabled={disabled}
      hitSlop={8}
      accessibilityRole="switch"
      accessibilityState={{ checked: isSymbol, disabled }}
      accessibilityLabel={
        isSymbol
          ? 'Symbol mode active. Tap to switch back to colour ink mode.'
          : 'Ink colour mode active. Tap to switch to accessible symbol mode.'
      }
      style={({ pressed }) => [
        styles.pill,
        isSymbol && styles.pillActive,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.row}>
        {isSymbol ? (
          <Compass size={14} color={colors.text.inverse} strokeWidth={2.2} />
        ) : (
          <Eye size={14} color={colors.text.primary} strokeWidth={2.2} />
        )}
        <AppText
          variant="label"
          tone={isSymbol ? 'inverse' : 'primary'}
          style={styles.label}
        >
          {isSymbol ? 'SYMBOLS' : 'INK'}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    minHeight: 34,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.background.surface,
    borderWidth: 1.5,
    borderColor: colors.border.default,
    justifyContent: 'center',
  },
  pillActive: {
    backgroundColor: colors.brand.cobalt,
    borderColor: colors.brand.cobalt,
  },
  pressed: {
    opacity: 0.85,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  label: {
    letterSpacing: 0.4,
  },
});
