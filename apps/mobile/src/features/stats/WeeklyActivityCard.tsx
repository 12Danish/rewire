import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { DailyXpPoint } from '@/api/client';
import { AppText, Surface } from '@/components';
import { colors, radius, spacing } from '@/theme';

interface WeeklyActivityCardProps {
  days: DailyXpPoint[];
  weekTotalXp: number;
}

export function WeeklyActivityCard({ days, weekTotalXp }: WeeklyActivityCardProps) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const maxXp = Math.max(120, ...days.map((d) => d.xp));
  const selectedDay = days.find((d) => d.date === selectedDate) ?? null;

  return (
    <Surface tone="surface" style={styles.card}>
      <View style={styles.headerRow}>
        <AppText variant="cardHeading">Training activity</AppText>
        <View style={styles.totalPill}>
          <AppText variant="caption" tone="cobalt" style={styles.tabular}>
            {weekTotalXp.toLocaleString('en-US')} XP this week
          </AppText>
        </View>
      </View>

      <View style={styles.chartRow}>
        {days.map((day) => {
          const isSelected = selectedDate === day.date;
          const hasActivity = day.xp > 0;
          const heightRatio = hasActivity ? Math.max(0.14, day.xp / maxXp) : 0.1;
          const barHeight = Math.round(heightRatio * 84);

          return (
            <Pressable
              key={day.date}
              onPress={() =>
                setSelectedDate((prev) => (prev === day.date ? null : day.date))
              }
              style={styles.barColumn}
              accessibilityRole="button"
              accessibilityLabel={`${day.day_label}: ${day.xp} XP`}
            >
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    { height: barHeight },
                    hasActivity
                      ? styles.barActive
                      : day.is_future
                        ? styles.barFuture
                        : styles.barInactive,
                    isSelected && styles.barSelected,
                  ]}
                />
              </View>
              <AppText
                variant="caption"
                tone={day.is_today ? 'cobalt' : 'muted'}
                style={[styles.dayLabel, day.is_today && styles.todayLabel]}
              >
                {day.day_label.slice(0, 1)}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {selectedDay ? (
        <AppText variant="caption" tone="secondary" style={styles.selectedInfo}>
          {selectedDay.day_label} ({selectedDay.date}):{' '}
          {selectedDay.xp.toLocaleString('en-US')} XP
        </AppText>
      ) : weekTotalXp === 0 ? (
        <AppText variant="caption" tone="muted">
          Complete a challenge to light up this week’s training bars.
        </AppText>
      ) : null}
    </Surface>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  totalPill: {
    backgroundColor: colors.interactive.primarySubtle,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
    fontWeight: '600',
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  barColumn: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  barTrack: {
    height: 88,
    width: '100%',
    maxWidth: 28,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  barFill: {
    width: '100%',
    borderRadius: radius.sm,
  },
  barActive: {
    backgroundColor: colors.brand.cobalt,
  },
  barInactive: {
    backgroundColor: colors.brand.stone,
  },
  barFuture: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.border.default,
  },
  barSelected: {
    borderWidth: 2,
    borderColor: colors.brand.mustard,
  },
  dayLabel: {
    fontSize: 12,
    lineHeight: 16,
  },
  todayLabel: {
    fontWeight: '700',
  },
  selectedInfo: {
    textAlign: 'center',
  },
});
