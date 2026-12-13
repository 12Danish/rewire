import React, { useCallback, useEffect } from 'react';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, Flame, Lock, LogOut, Play, Sparkles } from 'lucide-react-native';

import { StageNode } from '@/api/client';
import {
  AppText,
  Button,
  ProgressBar,
  Surface,
  Wordmark,
} from '@/components';
import { NoodleBadge } from '@/illustrations';
import { useAuthStore } from '@/store/authStore';
import { useProgressStore } from '@/store/progressStore';
import { colors, layout, radius, spacing } from '@/theme';

const PILLAR_COLORS: Record<StageNode['pillar'], string> = {
  focus: colors.brand.cobalt,
  logic: colors.brand.mustard,
  synthesis: colors.brand.vermilion,
};

const PILLAR_LABELS: Record<StageNode['pillar'], string> = {
  focus: 'FOCUS & SIGNAL',
  logic: 'STRUCTURED LOGIC',
  synthesis: 'CREATIVE SYNTHESIS',
};

const STAGGER_OFFSETS = [0, 26, -18, 22, -10];

export default function TimelineHomeScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const timeline = useProgressStore((s) => s.timeline);
  const loading = useProgressStore((s) => s.loading);
  const error = useProgressStore((s) => s.error);
  const loadTimeline = useProgressStore((s) => s.loadTimeline);
  const resetProgress = useProgressStore((s) => s.resetProgress);

  useEffect(() => {
    if (user) {
      void loadTimeline();
    }
  }, [user, loadTimeline]);

  useFocusEffect(
    useCallback(() => {
      if (user) {
        void loadTimeline();
      }
    }, [user, loadTimeline])
  );

  if (!user) {
    return <Redirect href="/" />;
  }

  if (!user.has_completed_diagnostic) {
    return <Redirect href="/(onboarding)/diagnostic" />;
  }

  const handleLogout = async () => {
    resetProgress();
    await logout();
    router.replace('/');
  };

  const handleStagePress = (stage: StageNode) => {
    if (stage.status === 'pro_locked') {
      router.push('/paywall');
      return;
    }
    if (stage.status === 'locked') {
      return;
    }
    router.push(`/exercise/${stage.stage_number}`);
  };

  const clarityScore = timeline?.clarity_score ?? 42;
  const gainPct = timeline?.mental_power_gain_pct ?? 0;
  const freeLeft = timeline
    ? Math.max(0, timeline.weekly_free_limit - timeline.weekly_free_used)
    : 2;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Bar */}
        <View style={styles.topBar}>
          <Wordmark size="standard" />
          <View style={styles.topMetrics}>
            <View style={styles.metricChip}>
              <Flame size={15} color={colors.brand.vermilion} strokeWidth={2.2} />
              <AppText variant="caption">
                {timeline?.streak_days ?? user.streak_days}d
              </AppText>
            </View>
            <View style={styles.metricChip}>
              <Sparkles size={15} color={colors.brand.cobalt} strokeWidth={2.2} />
              <AppText variant="caption" tone="cobalt">
                {timeline?.clarity_points ?? user.clarity_points} XP
              </AppText>
            </View>
            <Pressable
              onPress={handleLogout}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Sign out"
              style={styles.logoutBtn}
            >
              <LogOut size={18} color={colors.text.secondary} strokeWidth={2} />
            </Pressable>
          </View>
        </View>

        {/* Independent Clarity Summary Card */}
        <Surface tone="surface" style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <View>
              <AppText variant="label" tone="muted">
                INDEPENDENT CLARITY
              </AppText>
              <View style={styles.scoreRow}>
                <AppText variant="stat" tone="primary">
                  {clarityScore}%
                </AppText>
                {gainPct > 0 ? (
                  <View style={styles.gainBadge}>
                    <AppText variant="label" tone="inverse">
                      +{gainPct}% SHARPER
                    </AppText>
                  </View>
                ) : null}
              </View>
            </View>

            <View
              style={[
                styles.quotaBadge,
                timeline?.is_lifetime_pro && styles.proBadge,
              ]}
            >
              <AppText
                variant="label"
                tone={timeline?.is_lifetime_pro ? 'inverse' : 'secondary'}
              >
                {timeline?.is_lifetime_pro
                  ? 'LIFETIME PRO'
                  : `${freeLeft}/${timeline?.weekly_free_limit ?? 2} FREE / WK`}
              </AppText>
            </View>
          </View>

          <ProgressBar progress={clarityScore / 100} height={8} />

          <AppText variant="supporting" tone="secondary">
            {timeline?.is_lifetime_pro
              ? 'Unlimited daily rewiring unlocked for life.'
              : '2 free workouts/week maintains. Daily practice rewires.'}
          </AppText>
        </Surface>

        {/* Post-Stage-3 Paywall Nudge Banner (Phase 4 connects Stripe Checkout) */}
        {timeline?.should_show_paywall ? (
          <Surface tone="stone" style={styles.paywallBanner}>
            <View style={styles.paywallRow}>
              <NoodleBadge size={64} />
              <View style={styles.flex}>
                <AppText variant="label" tone="cobalt">
                  DON’T LOSE YOUR MOMENTUM
                </AppText>
                <AppText variant="cardHeading">
                  You’re already +{gainPct}% sharper across 3 stages.
                </AppText>
                <AppText variant="supporting" tone="secondary">
                  Pay once ($29). Think for life — unlock Stages 4+ and every
                  future exercise as AI evolves.
                </AppText>
              </View>
            </View>
            <Button
              label="Unlock Lifetime Pro — $29"
              onPress={() => router.push('/paywall')}
            />
          </Surface>
        ) : null}

        {/* Section Header */}
        <View style={styles.pathHeader}>
          <AppText variant="sectionHeading">Your Rewire Path</AppText>
          <AppText variant="supporting" tone="secondary">
            Complete each stage in order to strengthen independent thinking.
          </AppText>
        </View>

        {loading && !timeline ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={colors.brand.cobalt} />
          </View>
        ) : error && !timeline ? (
          <Surface tone="surface" style={styles.errorBox}>
            <AppText variant="body" tone="error">
              {error}
            </AppText>
            <Button
              label="Retry"
              variant="secondary"
              onPress={() => void loadTimeline()}
            />
          </Surface>
        ) : (
          <View style={styles.timelineList}>
            {(timeline?.stages ?? []).map((stage, index) => {
              const pillarColor = PILLAR_COLORS[stage.pillar];
              const isCompleted = stage.status === 'completed';
              const isCurrent = stage.status === 'current';
              const isProLocked = stage.status === 'pro_locked';
              const isLocked = stage.status === 'locked' || isProLocked;
              const offsetX = STAGGER_OFFSETS[index % STAGGER_OFFSETS.length];

              return (
                <View key={stage.stage_number} style={styles.stageRowWrapper}>
                  {/* Vertical Connector Line */}
                  {index > 0 ? (
                    <View
                      style={[
                        styles.connectorLine,
                        isCompleted || isCurrent
                          ? styles.connectorActive
                          : styles.connectorMuted,
                      ]}
                    />
                  ) : null}

                  <Pressable
                    onPress={() => handleStagePress(stage)}
                    disabled={stage.status === 'locked'}
                    accessibilityRole="button"
                    accessibilityLabel={`Stage ${stage.stage_number}: ${stage.title}`}
                    style={({ pressed }) => [
                      styles.stageCard,
                      isCurrent && styles.stageCardCurrent,
                      isLocked && styles.stageCardLocked,
                      pressed && stage.status !== 'locked' && styles.stageCardPressed,
                    ]}
                  >
                    {/* Left Geometric Bauhaus Node */}
                    <View
                      style={[
                        styles.nodeColumn,
                        { transform: [{ translateX: offsetX * 0.15 }] },
                      ]}
                    >
                      <View
                        style={[
                          styles.nodeCircle,
                          {
                            backgroundColor: isLocked
                              ? colors.brand.stone
                              : isCompleted
                                ? colors.feedback.success
                                : pillarColor,
                            borderColor: isCurrent
                              ? colors.brand.ink
                              : 'transparent',
                          },
                        ]}
                      >
                        {isCompleted ? (
                          <Check size={22} color={colors.text.inverse} strokeWidth={2.8} />
                        ) : isLocked ? (
                          <Lock size={19} color={colors.text.muted} strokeWidth={2.2} />
                        ) : (
                          <Play
                            size={20}
                            color={
                              stage.pillar === 'logic'
                                ? colors.brand.ink
                                : colors.text.inverse
                            }
                            strokeWidth={2.4}
                          />
                        )}
                      </View>
                      <AppText variant="label" tone="muted">
                        S{stage.stage_number}
                      </AppText>
                    </View>

                    {/* Stage Content */}
                    <View style={styles.stageBody}>
                      <View style={styles.stageMetaRow}>
                        <AppText
                          variant="label"
                          style={{
                            color: isLocked ? colors.text.muted : pillarColor,
                          }}
                        >
                          {isProLocked
                            ? 'LIFETIME VAULT'
                            : PILLAR_LABELS[stage.pillar]}
                        </AppText>
                        <AppText variant="caption" tone="muted">
                          {stage.duration_label} · +{stage.xp_reward} XP
                        </AppText>
                      </View>

                      <AppText
                        variant="cardHeading"
                        tone={isLocked ? 'muted' : 'primary'}
                      >
                        {stage.title}
                      </AppText>
                      <AppText variant="supporting" tone="secondary">
                        {stage.subtitle}
                      </AppText>

                      {isCurrent ? (
                        <View style={styles.startPill}>
                          <AppText variant="label" tone="inverse">
                            START STAGE {stage.stage_number} →
                          </AppText>
                        </View>
                      ) : isCompleted && stage.best_score !== null ? (
                        <AppText variant="caption" tone="success">
                          Completed · Best score {stage.best_score}% (Tap to replay)
                        </AppText>
                      ) : isProLocked ? (
                        <AppText variant="caption" tone="cobalt">
                          Unlock with Lifetime Pro ($29)
                        </AppText>
                      ) : null}
                    </View>
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}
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
    paddingTop: spacing.base,
    paddingBottom: spacing['3xl'],
    gap: spacing.lg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topMetrics: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  metricChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.background.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  logoutBtn: {
    padding: 6,
  },
  summaryCard: {
    gap: spacing.md,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 2,
  },
  gainBadge: {
    backgroundColor: colors.feedback.success,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  quotaBadge: {
    backgroundColor: colors.background.secondary,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  proBadge: {
    backgroundColor: colors.brand.cobalt,
  },
  paywallBanner: {
    gap: spacing.base,
  },
  paywallRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  pathHeader: {
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  loadingBox: {
    paddingVertical: spacing['3xl'],
    alignItems: 'center',
  },
  errorBox: {
    gap: spacing.md,
  },
  timelineList: {
    gap: 0,
  },
  stageRowWrapper: {
    alignItems: 'stretch',
  },
  connectorLine: {
    width: 3,
    height: 18,
    marginLeft: 43,
  },
  connectorActive: {
    backgroundColor: colors.brand.cobalt,
  },
  connectorMuted: {
    backgroundColor: colors.border.default,
  },
  stageCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.base,
    backgroundColor: colors.background.surface,
    borderWidth: 1.5,
    borderColor: colors.border.default,
    borderRadius: radius.lg,
    padding: spacing.base,
  },
  stageCardCurrent: {
    borderColor: colors.brand.cobalt,
    borderWidth: 2,
  },
  stageCardLocked: {
    opacity: 0.72,
    backgroundColor: colors.background.primary,
  },
  stageCardPressed: {
    transform: [{ scale: 0.99 }],
  },
  nodeColumn: {
    alignItems: 'center',
    gap: 6,
    width: 54,
  },
  nodeCircle: {
    width: 52,
    height: 52,
    borderRadius: radius.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageBody: {
    flex: 1,
    gap: 5,
  },
  stageMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
    flexWrap: 'wrap',
  },
  startPill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.brand.cobalt,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    marginTop: spacing.xs,
  },
});
