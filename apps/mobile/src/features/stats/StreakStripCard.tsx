import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { CalendarDays, Check, Flame, Trophy } from 'lucide-react-native';

import { DailyXpPoint } from '@/api/client';
import { AppText, Surface } from '@/components';
import { colors, radius, spacing } from '@/theme';

interface StreakStripCardProps {
  currentStreak: number;
  longestStreak: number;
  streakStrip: DailyXpPoint[];
  onOpenCalendar: () => void;
}

export function StreakStripCard({
  currentStreak,
  longestStreak,
  streakStrip,
  onOpenCalendar,
}: StreakStripCardProps) {
  return (
    <Surface tone="surface" style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.streakTitleGroup}>
          <View style={styles.flameIconBox}>
            <Flame size={20} color={colors.brand.vermilion} strokeWidth={2.4} />
          </View>
          <View style={styles.titleTextCol}>
            <AppText variant="cardHeading" style={styles.tabular} numberOfLines={1}>
              {currentStreak}-day streak
            </AppText>
            <View style={styles.bestRow}>
              <Trophy size={13} color="#B88414" strokeWidth={2.2} />
              <AppText variant="caption" tone="secondary" numberOfLines={1}>
                Best: {longestStreak} {longestStreak === 1 ? 'day' : 'days'}
              </AppText>
            </View>
          </View>
        </View>

        <Pressable
          onPress={onOpenCalendar}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="View full check-in calendar"
          style={({ pressed }) => [styles.calendarBtn, pressed && styles.pressed]}
        >
          <CalendarDays size={15} color={colors.brand.cobalt} strokeWidth={2.2} />
          <AppText variant="caption" tone="cobalt">
            Calendar
          </AppText>
        </Pressable>
      </View>

      {/* Compact 7-day Monday-Sunday Streak Strip */}
      <View style={styles.stripRow}>
        {streakStrip.map((day) => {
          const isCompleted = day.status === 'completed';
          const isToday = day.is_today;
          const isFuture = day.status === 'future';

          return (
            <View
              key={day.date}
              style={styles.dayCell}
              accessibilityLabel={`${day.day_label}: ${day.status}`}
            >
              <AppText
                variant="label"
                tone={isToday ? 'cobalt' : 'muted'}
                style={styles.dayInitial}
              >
                {day.day_label.slice(0, 1)}
              </AppText>
              <View
                style={[
                  styles.dayDot,
                  isCompleted && styles.dayCompleted,
                  !isCompleted && isToday && styles.dayToday,
                  !isCompleted && !isToday && !isFuture && styles.dayMissed,
                  isFuture && styles.dayFuture,
                ]}
              >
                {isCompleted ? (
                  <Check size={14} color={colors.text.inverse} strokeWidth={3} />
                ) : (
                  <View
                    style={[
                      styles.innerDot,
                      isToday && styles.innerDotToday,
                      isFuture && styles.innerDotFuture,
                    ]}
                  />
                )}
              </View>
            </View>
          );
        })}
      </View>
    </Surface>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.base,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  streakTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
    minWidth: 0,
  },
  flameIconBox: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: '#FDEEEB',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  titleTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  bestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  calendarBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.interactive.primarySubtle,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    flexShrink: 0,
  },
  pressed: {
    opacity: 0.78,
  },
  stripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 2,
  },
  dayCell: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  dayInitial: {
    fontSize: 11,
    lineHeight: 14,
  },
  dayDot: {
    width: 30,
    height: 30,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCompleted: {
    backgroundColor: colors.brand.cobalt,
  },
  dayToday: {
    borderWidth: 2,
    borderColor: colors.brand.mustard,
    backgroundColor: colors.background.primary,
  },
  dayMissed: {
    backgroundColor: colors.brand.stone,
  },
  dayFuture: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.border.default,
    backgroundColor: 'transparent',
  },
  innerDot: {
    width: 5,
    height: 5,
    borderRadius: radius.full,
    backgroundColor: colors.text.muted,
  },
  innerDotToday: {
    backgroundColor: colors.brand.cobalt,
  },
  innerDotFuture: {
    backgroundColor: colors.border.default,
  },
});
