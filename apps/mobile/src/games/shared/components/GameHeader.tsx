import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ArrowLeft, HelpCircle, Home, Volume2, VolumeX } from 'lucide-react-native';

import { AppText } from '@/components';
import { colors, radius, spacing } from '@/theme';

interface GameHeaderProps {
  stageLabel: string;
  soundMuted: boolean;
  onToggleMute: () => void;
  onBack?: () => void;
  backIcon?: 'back' | 'home';
  onHint?: () => void;
}

export function GameHeader({
  stageLabel,
  soundMuted,
  onToggleMute,
  onBack,
  backIcon = 'home',
  onHint,
}: GameHeaderProps) {
  return (
    <View style={styles.row}>
      <View style={styles.sideSlot}>
        {onBack ? (
          <Pressable
            onPress={onBack}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={
              backIcon === 'home' ? 'Return to home map' : 'Go back'
            }
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          >
            {backIcon === 'home' ? (
              <Home size={18} color={colors.brand.ink} strokeWidth={2.2} />
            ) : (
              <ArrowLeft size={19} color={colors.brand.ink} strokeWidth={2.3} />
            )}
          </Pressable>
        ) : (
          <View style={styles.placeholder} />
        )}
      </View>

      <View style={styles.centerBadge}>
        <AppText variant="label" tone="cobalt" style={styles.stageText}>
          {stageLabel}
        </AppText>
      </View>

      <View style={[styles.sideSlot, styles.sideSlotRight]}>
        {onHint ? (
          <Pressable
            onPress={onHint}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="How to play hint"
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          >
            <HelpCircle size={18} color={colors.brand.cobalt} strokeWidth={2.2} />
          </Pressable>
        ) : null}

        <Pressable
          onPress={onToggleMute}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={soundMuted ? 'Unmute game sounds' : 'Mute game sounds'}
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
        >
          {soundMuted ? (
            <VolumeX size={18} color={colors.text.muted} strokeWidth={2.2} />
          ) : (
            <Volume2 size={18} color={colors.brand.ink} strokeWidth={2.2} />
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  sideSlot: {
    minWidth: 84,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: spacing.xs,
  },
  sideSlotRight: {
    justifyContent: 'flex-end',
  },
  placeholder: {
    width: 38,
    height: 38,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.background.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.95 }],
  },
  centerBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.full,
    backgroundColor: colors.interactive.primarySubtle,
  },
  stageText: {
    fontSize: 11,
    letterSpacing: 1.1,
  },
});
