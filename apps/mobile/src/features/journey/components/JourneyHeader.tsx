import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Flame, LogIn, Settings, Sparkles } from 'lucide-react-native';

import { AppText, Wordmark } from '@/components';
import { colors, layout, radius, spacing } from '@/theme';

interface JourneyHeaderProps {
  xp: number;
  streakDays?: number;
  isPro?: boolean;
  isGuest?: boolean;
  onPressSettings?: () => void;
  onPressStats?: () => void;
  onPressPlan?: () => void;
  onPressSignIn?: () => void;
}

/**
 * Persistent compact game-style top bar placed outside the scrolling world canvas.
 * Houses wordmark, XP/streak metrics, plan pill, and inline settings/profile action.
 */
export function JourneyHeader({
  xp,
  streakDays = 0,
  isPro = false,
  isGuest = false,
  onPressSettings,
  onPressStats,
  onPressPlan,
  onPressSignIn,
}: JourneyHeaderProps) {
  return (
    <View style={styles.headerBar}>
      <Wordmark size="standard" />

      <View style={styles.rightCluster}>
        {!isGuest && streakDays > 0 ? (
          <Pressable
            onPress={onPressStats}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={`${streakDays} day streak`}
            style={({ pressed }) => [styles.metricChip, pressed && styles.pressed]}
          >
            <Flame size={14} color={colors.brand.vermilion} strokeWidth={2.3} />
            <AppText variant="caption" style={styles.tabular}>
              {streakDays}d
            </AppText>
          </Pressable>
        ) : null}

        <Pressable
          onPress={onPressStats ?? onPressSignIn}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={`${xp} XP`}
          style={({ pressed }) => [styles.metricChip, pressed && styles.pressed]}
        >
          <Sparkles size={14} color={colors.brand.cobalt} strokeWidth={2.3} />
          <AppText variant="caption" tone="cobalt" style={styles.tabular}>
            {xp} XP
          </AppText>
        </Pressable>

        {!isGuest ? (
          <>
            <Pressable
              onPress={onPressPlan}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={isPro ? 'Lifetime Pro active' : 'Free plan, upgrade to Pro'}
              style={({ pressed }) => [
                styles.planChip,
                isPro && styles.planChipPro,
                pressed && styles.pressed,
              ]}
            >
              <AppText
                variant="label"
                tone={isPro ? 'inverse' : 'primary'}
                style={styles.planText}
              >
                {isPro ? 'PRO' : 'FREE'}
              </AppText>
            </Pressable>

            <Pressable
              onPress={onPressSettings}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Stats and settings"
              style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
            >
              <Settings size={17} color={colors.brand.ink} strokeWidth={2.1} />
            </Pressable>
          </>
        ) : (
          <Pressable
            onPress={onPressSignIn}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Sign in or save progress"
            style={({ pressed }) => [styles.signInButton, pressed && styles.pressed]}
          >
            <LogIn size={14} color={colors.brand.cobalt} strokeWidth={2.3} />
            <AppText variant="caption" tone="cobalt">
              Save
            </AppText>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: layout.screenPaddingX,
    paddingVertical: spacing.sm,
    backgroundColor: colors.map.headerBg,
    borderBottomWidth: 1,
    borderBottomColor: colors.map.headerBorder,
  },
  rightCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metricChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.background.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.full,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  planChip: {
    backgroundColor: colors.brand.mustard,
    borderRadius: radius.full,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  planChipPro: {
    backgroundColor: colors.brand.cobalt,
  },
  planText: {
    fontSize: 10,
    lineHeight: 14,
  },
  iconButton: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    backgroundColor: colors.background.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signInButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.interactive.primarySubtle,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.97 }],
  },
});
