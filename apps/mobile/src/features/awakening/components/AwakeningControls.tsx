import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Volume2, VolumeX } from 'lucide-react-native';

import { AppText } from '@/components';
import { colors, radius, spacing, useResponsiveLayout } from '@/theme';

interface AwakeningControlsProps {
  muted: boolean;
  hideSkip: boolean;
  onToggleMute: () => void;
  onSkip: () => void;
}

export function AwakeningControls({
  muted,
  hideSkip,
  onToggleMute,
  onSkip,
}: AwakeningControlsProps) {
  const insets = useSafeAreaInsets();
  const { screenPaddingX } = useResponsiveLayout();

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.overlay,
        {
          top: Math.max(insets.top, spacing.sm) + spacing.sm,
          left: screenPaddingX,
          right: screenPaddingX,
        },
      ]}
    >
      <Pressable
        onPress={onToggleMute}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={muted ? 'Unmute intro audio' : 'Mute intro audio'}
        style={({ pressed }) => [
          styles.iconPill,
          pressed && styles.pressed,
        ]}
      >
        {muted ? (
          <VolumeX size={18} color={colors.text.secondary} strokeWidth={2.2} />
        ) : (
          <Volume2 size={18} color={colors.text.primary} strokeWidth={2.2} />
        )}
      </Pressable>

      {!hideSkip ? (
        <Pressable
          onPress={onSkip}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Skip intro"
          style={({ pressed }) => [
            styles.skipPill,
            pressed && styles.pressed,
          ]}
        >
          <AppText variant="caption" tone="secondary">
            Skip
          </AppText>
        </Pressable>
      ) : (
        <View style={styles.placeholder} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    zIndex: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconPill: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: 'rgba(250, 247, 239, 0.85)',
    borderWidth: 1,
    borderColor: colors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipPill: {
    minHeight: 44,
    paddingHorizontal: spacing.base,
    borderRadius: radius.full,
    backgroundColor: 'rgba(250, 247, 239, 0.85)',
    borderWidth: 1,
    borderColor: colors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.96 }],
  },
  placeholder: {
    width: 44,
    height: 44,
  },
});
