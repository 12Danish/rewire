import React from 'react';
import { StyleSheet, View } from 'react-native';
import { CheckCircle2, Flame, Sparkles, Star } from 'lucide-react-native';

import { AppText } from '@/components';
import { colors, radius, spacing, useResponsiveLayout } from '@/theme';

interface OverviewStatsGridProps {
  streakDays: number;
  totalXp: number;
  totalWorkouts: number;
  totalStars: number;
}

export function OverviewStatsGrid({
  streakDays,
  totalXp,
  totalWorkouts,
  totalStars,
}: OverviewStatsGridProps) {
  const { isTablet } = useResponsiveLayout();
  const items = [
    {
      key: 'streak',
      value: streakDays.toLocaleString('en-US'),
      label: streakDays === 1 ? 'Day streak' : 'Day streak',
      icon: <Flame size={19} color={colors.brand.vermilion} strokeWidth={2.3} />,
      bgTint: '#FDEEEB',
    },
    {
      key: 'xp',
      value: totalXp.toLocaleString('en-US'),
      label: 'Total XP',
      icon: <Sparkles size={19} color={colors.brand.cobalt} strokeWidth={2.3} />,
      bgTint: colors.interactive.primarySubtle,
    },
    {
      key: 'workouts',
      value: totalWorkouts.toLocaleString('en-US'),
      label: 'Workouts',
      icon: <CheckCircle2 size={19} color={colors.feedback.success} strokeWidth={2.3} />,
      bgTint: '#E8F3EC',
    },
    {
      key: 'stars',
      value: totalStars.toLocaleString('en-US'),
      label: 'Stars earned',
      icon: (
        <Star
          size={19}
          color="#B88414"
          fill={colors.brand.mustard}
          strokeWidth={2.1}
        />
      ),
      bgTint: '#FBF2DB',
    },
  ];

  return (
    <View style={styles.grid}>
      {items.map((item) => (
        <View
          key={item.key}
          style={[styles.cell, isTablet && styles.cellTablet]}
          accessibilityLabel={`${item.value} ${item.label}`}
        >
          <View style={[styles.iconWrap, { backgroundColor: item.bgTint }]}>
            {item.icon}
          </View>
          <View style={styles.valueCol}>
            <AppText
              variant="sectionHeading"
              tone="primary"
              style={styles.valueText}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {item.value}
            </AppText>
            <AppText variant="caption" tone="muted" numberOfLines={1}>
              {item.label}
            </AppText>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  cell: {
    width: '47%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.background.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.base,
    minWidth: 126,
  },
  cellTablet: {
    width: '23%',
    minWidth: 140,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  valueCol: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  valueText: {
    fontVariant: ['tabular-nums'],
    fontWeight: '700',
  },
});
