import React, { useCallback, useEffect } from 'react';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { CalendarDays, Flame, LogOut, Trophy } from 'lucide-react-native';

import { DailyXpPoint } from '@/api/client';
import { AppText, Button, ProgressBar, Surface, Wordmark } from '@/components';
import { NoodleBadge } from '@/illustrations';
import { useAuthStore } from '@/store/authStore';
import { useOnboardingStore } from '@/store/onboardingStore';
import { useProgressStore } from '@/store/progressStore';
import { colors, layout, radius, spacing } from '@/theme';

const WEEKDAY_HEADERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function buildCurrentMonthGrid(checkinDates: string[]) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const todayIso = now.toISOString().slice(0, 10);
  const checkinSet = new Set(checkinDates);

  const monthLabel = now.toLocaleString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const firstDay = new Date(year, month, 1);
  // Monday-first index (0 = Mon .. 6 = Sun)
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: Array<{
    key: string;
    day: number | null;
    checkedIn: boolean;
    isToday: boolean;
  }> = [];

  for (let i = 0; i < startOffset; i++) {
    cells.push({ key: `pad-${i}`, day: null, checkedIn: false, isToday: false });
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({
      key: iso,
      day: d,
      checkedIn: checkinSet.has(iso),
      isToday: iso === todayIso,
    });
  }

  return { monthLabel, cells };
}

function WeeklyXpChart({ data }: { data: DailyXpPoint[] }) {
  const width = 280;
  const height = 110;
  const padX = 16;
  const padY = 14;
  const maxXp = Math.max(200, ...data.map((d) => d.xp));

  const points = data.map((d, idx) => {
    const x =
      data.length > 1
        ? padX + (idx / (data.length - 1)) * (width - padX * 2)
        : width / 2;
    const y = height - padY - (d.xp / maxXp) * (height - padY * 2);
    return { x, y, ...d };
  });

  const polylineStr = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <View style={styles.chartWrap}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        {/* Horizontal Gridlines */}
        {[0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = height - padY - ratio * (height - padY * 2);
          return (
            <Line
              key={ratio}
              x1={padX}
              y1={y}
              x2={width - padX}
              y2={y}
              stroke={colors.border.default}
              strokeWidth={1}
              strokeDasharray="4 4"
            />
          );
        })}

        {/* Cobalt Weekly Curve */}
        {points.length > 1 ? (
          <Polyline
            points={polylineStr}
            fill="none"
            stroke={colors.brand.cobalt}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}

        {/* Data Nodes */}
        {points.map((p) => (
          <Circle
            key={p.date}
            cx={p.x}
            cy={p.y}
            r={p.xp > 0 ? 5 : 3}
            fill={p.xp > 0 ? colors.brand.cobalt : colors.brand.stone}
            stroke={colors.background.surface}
            strokeWidth={2}
          />
        ))}
      </Svg>

      <View style={styles.chartLabelsRow}>
        {points.map((p) => (
          <AppText key={p.date} variant="caption" tone="muted">
            {p.day_label.slice(0, 1)}
          </AppText>
        ))}
      </View>
    </View>
  );
}

export default function StatsScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const stats = useProgressStore((s) => s.stats);
  const loadStats = useProgressStore((s) => s.loadStats);
  const resetProgress = useProgressStore((s) => s.resetProgress);
  const resetForDev = useOnboardingStore((s) => s.resetForDev);

  useEffect(() => {
    if (user) {
      void loadStats();
    }
  }, [user, loadStats]);

  useFocusEffect(
    useCallback(() => {
      if (user) {
        void loadStats();
      }
    }, [user, loadStats])
  );

  if (!user) {
    return <Redirect href="/" />;
  }

  const handleLogout = async () => {
    resetProgress();
    await logout();
    router.replace('/');
  };

  const handleDevReplayAwakening = async () => {
    await resetForDev();
    resetProgress();
    await logout();
    router.replace('/');
  };

  const checkinDates = stats?.checkin_dates ?? [];
  const { monthLabel, cells } = buildCurrentMonthGrid(checkinDates);
  const weeklyData: DailyXpPoint[] = stats?.weekly_xp ?? [
    { date: '1', day_label: 'Mon', xp: 0 },
    { date: '2', day_label: 'Tue', xp: 0 },
    { date: '3', day_label: 'Wed', xp: 0 },
    { date: '4', day_label: 'Thu', xp: 0 },
    { date: '5', day_label: 'Fri', xp: 0 },
    { date: '6', day_label: 'Sat', xp: 0 },
    { date: '7', day_label: 'Sun', xp: 0 },
  ];
  const weeklyTotal = weeklyData.reduce((sum, d) => sum + d.xp, 0);
  const isPro = Boolean(stats?.is_lifetime_pro || user.is_lifetime_pro);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.topBar}>
          <Wordmark size="standard" />
          <Pressable
            onPress={handleLogout}
            hitSlop={10}
            style={styles.logoutChip}
          >
            <LogOut size={16} color={colors.text.secondary} strokeWidth={2} />
            <AppText variant="caption" tone="secondary">
              Sign out
            </AppText>
          </Pressable>
        </View>

        {/* Noodle Profile Card */}
        <Surface tone="surface" style={styles.profileCard}>
          <View style={styles.profileTop}>
            <NoodleBadge size={74} />
            <View style={styles.flex}>
              <View style={styles.badgeRow}>
                <View style={[styles.planBadge, isPro && styles.planBadgePro]}>
                  <AppText variant="label" tone={isPro ? 'inverse' : 'primary'}>
                    {isPro ? 'LIFETIME PRO' : 'FREE PLAN'}
                  </AppText>
                </View>
              </View>
              <AppText variant="cardHeading" numberOfLines={1}>
                {user.email.split('@')[0]}
              </AppText>
              <AppText variant="caption" tone="muted">
                {user.email} · Joined {stats?.member_since ?? 'Recently'}
              </AppText>
            </View>
          </View>

          <View style={styles.statsStrip}>
            <View style={styles.stripCell}>
              <AppText variant="sectionHeading" tone="cobalt">
                {stats?.clarity_score ?? 42}%
              </AppText>
              <AppText variant="caption" tone="muted">
                Clarity
              </AppText>
            </View>
            <View style={styles.stripDivider} />
            <View style={styles.stripCell}>
              <AppText variant="sectionHeading">
                {stats?.total_xp ?? user.clarity_points}
              </AppText>
              <AppText variant="caption" tone="muted">
                Total XP
              </AppText>
            </View>
            <View style={styles.stripDivider} />
            <View style={styles.stripCell}>
              <AppText variant="sectionHeading">
                {stats?.total_workouts ?? 0}
              </AppText>
              <AppText variant="caption" tone="muted">
                Workouts
              </AppText>
            </View>
          </View>

          {!isPro ? (
            <Button
              label="Unlock Lifetime Pro — $29"
              onPress={() => router.push('/paywall')}
            />
          ) : null}
        </Surface>

        {/* Check-In Streak Calendar */}
        <Surface tone="surface" style={styles.calendarCard}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardTitleGroup}>
              <CalendarDays size={18} color={colors.brand.cobalt} strokeWidth={2.2} />
              <AppText variant="cardHeading">Check-In Calendar</AppText>
            </View>
            <AppText variant="caption" tone="muted">
              {monthLabel}
            </AppText>
          </View>

          <View style={styles.streakPillsRow}>
            <View style={styles.streakPill}>
              <Flame size={15} color={colors.brand.vermilion} strokeWidth={2.2} />
              <AppText variant="caption">
                Current: {stats?.current_streak ?? user.streak_days} day
                {(stats?.current_streak ?? user.streak_days) === 1 ? '' : 's'}
              </AppText>
            </View>
            <View style={styles.streakPill}>
              <Trophy size={15} color={colors.brand.mustard} strokeWidth={2.2} />
              <AppText variant="caption">
                Best: {stats?.longest_streak ?? user.streak_days} day
                {(stats?.longest_streak ?? user.streak_days) === 1 ? '' : 's'}
              </AppText>
            </View>
          </View>

          {/* Weekday Headers */}
          <View style={styles.calendarGrid}>
            {WEEKDAY_HEADERS.map((label, i) => (
              <View key={`hdr-${i}`} style={styles.calendarCell}>
                <AppText variant="label" tone="muted">
                  {label}
                </AppText>
              </View>
            ))}

            {/* Month Days */}
            {cells.map((cell) => (
              <View key={cell.key} style={styles.calendarCell}>
                {cell.day !== null ? (
                  <View
                    style={[
                      styles.dayCircle,
                      cell.checkedIn && styles.dayCircleChecked,
                      cell.isToday && !cell.checkedIn && styles.dayCircleToday,
                    ]}
                  >
                    <AppText
                      variant="caption"
                      tone={cell.checkedIn ? 'inverse' : 'primary'}
                    >
                      {cell.day}
                    </AppText>
                  </View>
                ) : null}
              </View>
            ))}
          </View>

          <AppText variant="caption" tone="muted">
            {checkinDates.length} total check-in day
            {checkinDates.length === 1 ? '' : 's'} logged. Complete 1 workout a
            day to keep your Cobalt streak unbroken.
          </AppText>
        </Surface>

        {/* Weekly Progress Chart */}
        <Surface tone="surface" style={styles.weeklyCard}>
          <View style={styles.cardHeaderRow}>
            <AppText variant="cardHeading">Weekly Progress</AppText>
            <AppText variant="caption" tone="cobalt">
              {weeklyTotal} XP this week
            </AppText>
          </View>
          <WeeklyXpChart data={weeklyData} />
        </Surface>

        {/* Cognitive Pillar Breakdown */}
        <Surface tone="surface" style={styles.pillarsCard}>
          <AppText variant="cardHeading">Cognitive Pillars</AppText>
          {(stats?.pillar_stats ?? []).map((p) => (
            <View key={p.pillar} style={styles.pillarRow}>
              <View style={styles.pillarLabelRow}>
                <AppText variant="supporting">{p.label}</AppText>
                <AppText variant="caption" tone="cobalt">
                  {p.score}%
                </AppText>
              </View>
              <ProgressBar progress={p.score / 100} height={8} />
            </View>
          ))}
        </Surface>

        {/* Developer-Only First-Launch Reset (Hidden in Production Builds) */}
        {__DEV__ ? (
          <Surface tone="stone" style={styles.pillarsCard}>
            <AppText variant="label" tone="secondary">
              DEVELOPER TOOLS
            </AppText>
            <AppText variant="supporting" tone="secondary">
              Resets first-launch onboarding storage and signs out so you can
              replay The Awakening cinematic from 0.0s.
            </AppText>
            <Button
              label="Replay Awakening (Dev)"
              variant="secondary"
              onPress={() => void handleDevReplayAwakening()}
            />
          </Surface>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  flex: {
    flex: 1,
  },
  container: {
    paddingHorizontal: layout.screenPaddingX,
    paddingTop: spacing.sm,
    paddingBottom: spacing['3xl'],
    gap: spacing.lg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logoutChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.background.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  profileCard: {
    gap: spacing.base,
  },
  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  badgeRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  planBadge: {
    backgroundColor: colors.brand.mustard,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  planBadgePro: {
    backgroundColor: colors.brand.cobalt,
  },
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: spacing.sm,
    backgroundColor: colors.background.primary,
    borderRadius: radius.md,
  },
  stripCell: {
    alignItems: 'center',
    gap: 2,
  },
  stripDivider: {
    width: 1,
    height: 32,
    backgroundColor: colors.border.default,
  },
  calendarCard: {
    gap: spacing.md,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  cardTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  streakPillsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.background.primary,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calendarCell: {
    width: '14.285%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircle: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircleChecked: {
    backgroundColor: colors.brand.cobalt,
  },
  dayCircleToday: {
    borderWidth: 2,
    borderColor: colors.brand.mustard,
    backgroundColor: colors.background.primary,
  },
  weeklyCard: {
    gap: spacing.md,
  },
  chartWrap: {
    gap: spacing.xs,
  },
  chartLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  pillarsCard: {
    gap: spacing.md,
  },
  pillarRow: {
    gap: 6,
  },
  pillarLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
