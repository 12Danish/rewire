import React, { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CompleteStageResponse } from '@/api/client';
import { AppText, Button, ProgressBar, Surface, Wordmark } from '@/components';
import { NoodleBadge } from '@/illustrations';
import { useProgressStore } from '@/store/progressStore';
import { colors, layout, radius, spacing } from '@/theme';

export default function ExerciseShellScreen() {
  const router = useRouter();
  const { stageId } = useLocalSearchParams<{ stageId: string }>();
  const stageNumber = Number(stageId) || 1;

  const timeline = useProgressStore((s) => s.timeline);
  const completeStage = useProgressStore((s) => s.completeStage);
  const loading = useProgressStore((s) => s.loading);
  const error = useProgressStore((s) => s.error);

  const [result, setResult] = useState<CompleteStageResponse | null>(null);

  const stageMeta = timeline?.stages.find(
    (s) => s.stage_number === stageNumber
  );

  const handleFinishStub = async () => {
    try {
      const completion = await completeStage(stageNumber, 92);
      setResult(completion);
    } catch {
      // error stored in progressStore
    }
  };

  if (result) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.topRow}>
            <Wordmark size="standard" />
            <AppText variant="label" tone="success">
              STAGE {stageNumber} COMPLETE
            </AppText>
          </View>

          <View style={styles.victoryBody}>
            <NoodleBadge size={96} />
            <AppText variant="pageHeading">Brain cells fired up.</AppText>
            <AppText variant="body" tone="secondary">
              You completed Stage {stageNumber} and earned +{result.points_earned}{' '}
              Clarity Points.
            </AppText>

            <Surface tone="surface" style={styles.resultCard}>
              <View style={styles.resultRow}>
                <View style={styles.resultStat}>
                  <AppText variant="stat" tone="cobalt">
                    +{result.points_earned}
                  </AppText>
                  <AppText variant="caption" tone="muted">
                    Clarity XP
                  </AppText>
                </View>
                <View style={styles.divider} />
                <View style={styles.resultStat}>
                  <AppText variant="stat" tone="success">
                    {result.clarity_score}%
                  </AppText>
                  <AppText variant="caption" tone="muted">
                    Clarity Score (+{result.mental_power_gain_pct}%)
                  </AppText>
                </View>
              </View>
            </Surface>

            {result.should_show_paywall ? (
              <Surface tone="stone" style={styles.paywallTeaser}>
                <AppText variant="label" tone="cobalt">
                  3 STAGES COMPLETED
                </AppText>
                <AppText variant="cardHeading">
                  You’re already +{result.mental_power_gain_pct}% sharper — don’t
                  stop now.
                </AppText>
                <AppText variant="supporting" tone="secondary">
                  2 free workouts a week only maintains. Unlock daily rewiring
                  and Stages 4+ forever for a one-time $29.
                </AppText>
              </Surface>
            ) : null}
          </View>

          <View style={styles.victoryFooter}>
            {result.should_show_paywall ? (
              <>
                <Button
                  label="Unlock Lifetime Pro — $29"
                  onPress={() => router.replace('/paywall')}
                />
                <Button
                  label="Back to my path"
                  variant="ghost"
                  onPress={() => router.replace('/(main)/home')}
                />
              </>
            ) : (
              <Button
                label="Back to my path"
                onPress={() => router.replace('/(main)/home')}
              />
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topSection}>
          <View style={styles.topRow}>
            <Pressable onPress={() => router.back()} hitSlop={12}>
              <AppText variant="caption" tone="secondary">
                ← Exit
              </AppText>
            </Pressable>
            <AppText variant="label" tone="cobalt">
              STAGE {stageNumber}
            </AppText>
          </View>
          <ProgressBar progress={0.5} height={6} />
        </View>

        <View style={styles.workoutBody}>
          <View style={styles.badgePill}>
            <AppText variant="label" tone="primary">
              {stageMeta?.duration_label ?? '3 min'} · +
              {stageMeta?.xp_reward ?? 150} XP
            </AppText>
          </View>
          <AppText variant="pageHeading">
            {stageMeta?.title ?? `Stage ${stageNumber} Workout`}
          </AppText>
          <AppText variant="body" tone="secondary">
            {stageMeta?.subtitle ??
              'Interactive cognitive challenge runner ready for Phase 5 exercises.'}
          </AppText>

          <Surface tone="surface" style={styles.shellNote}>
            <AppText variant="label" tone="muted">
              PHASE 3 EXERCISE SHELL
            </AppText>
            <AppText variant="body" tone="secondary">
              This runner is wired directly to FastAPI & PostgreSQL. Tap below
              to simulate completing Stage {stageNumber} and watch your Clarity
              Score, XP, and Timeline progress update live.
            </AppText>
          </Surface>

          {error ? (
            <AppText variant="caption" tone="error">
              {error}
            </AppText>
          ) : null}
        </View>

        <Button
          label={`Complete Stage ${stageNumber}`}
          onPress={handleFinishStub}
          loading={loading}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: layout.screenPaddingX,
    paddingTop: spacing.base,
    paddingBottom: spacing['2xl'],
    justifyContent: 'space-between',
    gap: spacing.xl,
  },
  topSection: {
    gap: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  workoutBody: {
    gap: spacing.base,
  },
  badgePill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.brand.mustard,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  shellNote: {
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  victoryBody: {
    gap: spacing.base,
  },
  resultCard: {
    marginTop: spacing.xs,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  resultStat: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  divider: {
    width: 1,
    height: 44,
    backgroundColor: colors.border.default,
  },
  paywallTeaser: {
    gap: spacing.xs,
  },
  victoryFooter: {
    gap: spacing.sm,
  },
});
