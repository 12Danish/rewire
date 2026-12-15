import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Flame, LogIn, Sparkles } from 'lucide-react-native';

import { AppText, Wordmark } from '@/components';
import { colors, radius, spacing, useResponsiveLayout } from '@/theme';

interface JourneyHeaderProps {
  xp: number;
  streakDays?: number;
  isGuest?: boolean;
  onPressSignIn?: () => void;
}

function formatXpCompact(xp: number): string {
  if (xp >= 100000) {
    return `${(xp / 1000).toFixed(0)}k`;
  }
  if (xp >= 10000) {
    return `${(xp / 1000).toFixed(1)}k`;
  }
  return xp.toLocaleString('en-US');
}

/**
 * Clean 3-element Path header outside ScrollView:
 * Left: rewire. wordmark
 * Right: canonical Streak + Total XP (or Save action for guests).
 * No Pro badge, no duplicate Stats link, no floating Settings gear.
 */
export function JourneyHeader({
  xp,
  streakDays = 0,
  isGuest = false,
  onPressSignIn,
}: JourneyHeaderProps) {
  const { screenPaddingX, dashboardColumnStyle } = useResponsiveLayout();

  return (
    <View style={[styles.headerBar, { paddingHorizontal: screenPaddingX }]}>
      <View style={[styles.headerInner, dashboardColumnStyle]}>
        <Wordmark size="standard" />

        <View style={styles.rightCluster}>
          {!isGuest ? (
            <>
              <View
                style={styles.metricItem}
                accessibilityLabel={`${streakDays} day streak`}
              >
                <Flame size={17} color={colors.brand.vermilion} strokeWidth={2.3} />
                <AppText variant="button" tone="primary" style={styles.tabular}>
                  {streakDays}
                </AppText>
              </View>

              <View
                style={styles.metricItem}
                accessibilityLabel={`${xp} total XP`}
              >
                <Sparkles size={17} color={colors.brand.cobalt} strokeWidth={2.3} />
                <AppText variant="button" tone="cobalt" style={styles.tabular}>
                  {formatXpCompact(xp)}
                </AppText>
              </View>
            </>
          ) : (
            <>
              <View
                style={styles.metricItem}
                accessibilityLabel={`${xp} provisional XP`}
              >
                <Sparkles size={16} color={colors.brand.cobalt} strokeWidth={2.3} />
                <AppText variant="button" tone="cobalt" style={styles.tabular}>
                  {formatXpCompact(xp)} XP
                </AppText>
              </View>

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
            </>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerBar: {
    paddingVertical: spacing.sm,
    backgroundColor: colors.map.headerBg,
    borderBottomWidth: 1,
    borderBottomColor: colors.map.headerBorder,
  },
  headerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rightCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.base,
    flexShrink: 1,
  },
  metricItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
    fontWeight: '700',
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
