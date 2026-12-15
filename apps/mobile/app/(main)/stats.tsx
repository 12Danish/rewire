import React, { useCallback, useState } from 'react';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Button, Surface } from '@/components';
import {
  AccountSheet,
  AchievementsSection,
  CognitiveRadarCard,
  MonthlyCalendarSheet,
  OverviewStatsGrid,
  ProfileHeader,
  StreakStripCard,
  WeeklyActivityCard,
} from '@/features/stats';
import { useAuthStore } from '@/store/authStore';
import { useOnboardingStore } from '@/store/onboardingStore';
import { useProgressStore } from '@/store/progressStore';
import { colors, radius, spacing, useResponsiveLayout } from '@/theme';

function StatsSkeleton() {
  return (
    <View style={styles.skeletonWrap}>
      <Surface tone="stone" style={styles.skeletonHeader} />
      <View style={styles.skeletonGrid}>
        <Surface tone="stone" style={styles.skeletonTile} />
        <Surface tone="stone" style={styles.skeletonTile} />
        <Surface tone="stone" style={styles.skeletonTile} />
        <Surface tone="stone" style={styles.skeletonTile} />
      </View>
      <Surface tone="stone" style={styles.skeletonRadar} />
      <Surface tone="stone" style={styles.skeletonBand} />
    </View>
  );
}

export default function StatsScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const updateProfile = useAuthStore((s) => s.updateProfile);

  const stats = useProgressStore((s) => s.stats);
  const statsError = useProgressStore((s) => s.statsError);
  const loadStats = useProgressStore((s) => s.loadStats);
  const resetProgress = useProgressStore((s) => s.resetProgress);
  const resetForDev = useOnboardingStore((s) => s.resetForDev);

  const { screenPaddingX, dashboardColumnStyle } = useResponsiveLayout();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [retrying, setRetrying] = useState(false);

  const userId = user?.id ?? null;

  useFocusEffect(
    useCallback(() => {
      if (userId) {
        void loadStats();
      }
    }, [userId, loadStats]),
  );

  if (!user) {
    return <Redirect href="/" />;
  }

  const handleRetry = async () => {
    setRetrying(true);
    try {
      await loadStats();
    } finally {
      setRetrying(false);
    }
  };

  const handleSaveDisplayName = async (name: string) => {
    await updateProfile({ display_name: name });
    await loadStats();
  };

  const handleUpgradePro = () => {
    setAccountOpen(false);
    router.push('/paywall');
  };

  const handleLogout = async () => {
    setAccountOpen(false);
    await resetForDev();
    resetProgress();
    await logout();
    router.replace('/');
  };

  const handleDevReplayAwakening = async () => {
    setAccountOpen(false);
    await resetForDev();
    resetProgress();
    await logout();
    router.replace('/');
  };

  const displayName =
    stats?.display_name ||
    user.display_name ||
    user.email.split('@')[0] ||
    'Thinker';
  const isPro = Boolean(stats?.is_lifetime_pro ?? user.is_lifetime_pro);
  const chapterLabel = stats?.current_chapter_label || 'Chapter 1: The Awakening';
  const memberSince = stats?.member_since || '';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingHorizontal: screenPaddingX },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.column, dashboardColumnStyle]}>
          <ProfileHeader
          displayName={displayName}
          isPro={isPro}
          chapterLabel={chapterLabel}
          onOpenAccount={() => setAccountOpen(true)}
        />

        {statsError && !stats ? (
          <Surface tone="surface" style={styles.errorCard}>
            <AppText variant="cardHeading">Could not load progress</AppText>
            <AppText variant="supporting" tone="secondary">
              {statsError}
            </AppText>
            <Button
              label="Try again"
              onPress={handleRetry}
              loading={retrying}
            />
          </Surface>
        ) : null}

        {!stats && !statsError ? <StatsSkeleton /> : null}

        {stats ? (
          <>
            <OverviewStatsGrid
              streakDays={stats.current_streak}
              totalXp={stats.total_xp}
              totalWorkouts={stats.total_workouts}
              totalStars={stats.total_stars}
            />

            <CognitiveRadarCard profile={stats.cognitive_profile} />

            <WeeklyActivityCard
              days={stats.weekly_xp}
              weekTotalXp={stats.week_total_xp}
            />

            <StreakStripCard
              currentStreak={stats.current_streak}
              longestStreak={stats.longest_streak}
              streakStrip={stats.streak_strip}
              onOpenCalendar={() => setCalendarOpen(true)}
            />

            <AchievementsSection achievements={stats.achievements} />
          </>
        ) : null}
        </View>
      </ScrollView>

      <MonthlyCalendarSheet
        visible={calendarOpen}
        checkinDates={stats?.checkin_dates ?? []}
        currentStreak={stats?.current_streak ?? 0}
        longestStreak={stats?.longest_streak ?? 0}
        onClose={() => setCalendarOpen(false)}
      />

      <AccountSheet
        visible={accountOpen}
        displayName={displayName}
        email={user.email}
        memberSince={memberSince}
        isPro={isPro}
        onClose={() => setAccountOpen(false)}
        onSaveDisplayName={handleSaveDisplayName}
        onUpgradePro={handleUpgradePro}
        onLogout={handleLogout}
        onDevReplayAwakening={__DEV__ ? handleDevReplayAwakening : undefined}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  container: {
    paddingTop: spacing.sm,
    paddingBottom: spacing['3xl'],
  },
  column: {
    gap: spacing.lg,
  },
  errorCard: {
    gap: spacing.md,
  },
  skeletonWrap: {
    gap: spacing.lg,
  },
  skeletonHeader: {
    height: 76,
    borderRadius: radius.lg,
  },
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  skeletonTile: {
    width: '48%',
    height: 88,
    borderRadius: radius.lg,
  },
  skeletonRadar: {
    height: 290,
    borderRadius: radius.lg,
  },
  skeletonBand: {
    height: 150,
    borderRadius: radius.lg,
  },
});
