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
import Svg, { Circle, Path } from 'react-native-svg';
import { Check, Flame, Lock, Play, Sparkles, Star } from 'lucide-react-native';

import { StageNode } from '@/api/client';
import { AppText, Button, Surface, Wordmark } from '@/components';
import { NoodleBadge } from '@/illustrations';
import { useAuthStore } from '@/store/authStore';
import { useProgressStore } from '@/store/progressStore';
import { colors, layout, radius, spacing } from '@/theme';

const PILLAR_COLORS: Record<StageNode['pillar'], string> = {
  focus: colors.brand.cobalt,
  logic: colors.brand.mustard,
  synthesis: colors.brand.vermilion,
};

// Alternating X offsets to align stage medallions onto our winding Bauhaus S-road
const NODE_ALIGNMENTS: ('center' | 'left' | 'right')[] = [
  'center',
  'left',
  'right',
  'left',
  'center',
];

function getStars(bestScore: number | null): number {
  if (bestScore === null) return 0;
  if (bestScore >= 90) return 3;
  if (bestScore >= 70) return 2;
  return 1;
}

export default function JourneyMapScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const timeline = useProgressStore((s) => s.timeline);
  const loading = useProgressStore((s) => s.loading);
  const error = useProgressStore((s) => s.error);
  const loadTimeline = useProgressStore((s) => s.loadTimeline);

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
  const isPro = Boolean(timeline?.is_lifetime_pro || user.is_lifetime_pro);
  const stages = timeline?.stages ?? [];
  const currentStage = stages.find((s) => s.status === 'current');

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Metrics Bar */}
        <View style={styles.topBar}>
          <Wordmark size="standard" />
          <View style={styles.topMetrics}>
            <Pressable
              onPress={() => router.push('/(main)/stats')}
              style={styles.metricChip}
            >
              <Flame size={15} color={colors.brand.vermilion} strokeWidth={2.2} />
              <AppText variant="caption">
                {timeline?.streak_days ?? user.streak_days}d
              </AppText>
            </Pressable>
            <Pressable
              onPress={() => router.push('/(main)/stats')}
              style={styles.metricChip}
            >
              <Sparkles size={15} color={colors.brand.cobalt} strokeWidth={2.2} />
              <AppText variant="caption" tone="cobalt">
                {timeline?.clarity_points ?? user.clarity_points} XP
              </AppText>
            </Pressable>
            <Pressable
              onPress={() => {
                if (!isPro) router.push('/paywall');
              }}
              style={[styles.planChip, isPro && styles.planChipPro]}
            >
              <AppText variant="label" tone={isPro ? 'inverse' : 'primary'}>
                {isPro ? 'PRO' : 'FREE'}
              </AppText>
            </Pressable>
          </View>
        </View>

        {/* Bauhaus Section Header Banner */}
        <View style={styles.sectionBanner}>
          <View style={styles.sectionBannerCopy}>
            <AppText variant="label" style={styles.bannerEyebrow}>
              SECTION 1 · COGNITIVE FITNESS
            </AppText>
            <AppText variant="sectionHeading" tone="inverse">
              Break AI Autopilot
            </AppText>
            <AppText variant="supporting" style={styles.bannerSub}>
              Clarity {clarityScore}%
              {gainPct > 0 ? ` (+${gainPct}% sharper)` : ''} ·{' '}
              {isPro ? 'Unlimited daily workouts' : '2 free / week'}
            </AppText>
          </View>
          <View style={styles.bannerRightCircle}>
            <AppText variant="cardHeading" tone="primary">
              {timeline?.completed_stages_count ?? 0}/{stages.length || 5}
            </AppText>
          </View>
        </View>

        {/* Post-Stage-3 Paywall Nudge */}
        {timeline?.should_show_paywall ? (
          <Surface tone="stone" style={styles.paywallBanner}>
            <View style={styles.paywallRow}>
              <NoodleBadge size={60} />
              <View style={styles.flex}>
                <AppText variant="label" tone="cobalt">
                  DON’T LOSE YOUR MOMENTUM
                </AppText>
                <AppText variant="cardHeading">
                  Already +{gainPct}% sharper across 3 stages.
                </AppText>
              </View>
            </View>
            <Button
              label="Unlock Lifetime Pro — $29"
              onPress={() => router.push('/paywall')}
            />
          </Surface>
        ) : null}

        {/* Winding Bauhaus Journey Map */}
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
          <View style={styles.mapCanvas}>
            {/* Decorative Bauhaus Winding SVG Road */}
            <View style={styles.svgRoadLayer} pointerEvents="none">
              <Svg width="100%" height={stages.length * 146} viewBox="0 0 320 730">
                {/* Warm Stone Bauhaus Road */}
                <Path
                  d="M 160 40 C 160 110, 75 110, 75 185 C 75 260, 245 260, 245 335 C 245 410, 80 410, 80 485 C 80 560, 160 560, 160 650"
                  stroke={colors.brand.stone}
                  strokeWidth={34}
                  strokeLinecap="round"
                  fill="none"
                />
                {/* Crisp Cream Dashed Centerline */}
                <Path
                  d="M 160 40 C 160 110, 75 110, 75 185 C 75 260, 245 260, 245 335 C 245 410, 80 410, 80 485 C 80 560, 160 560, 160 650"
                  stroke={colors.brand.cream}
                  strokeWidth={3}
                  strokeDasharray="8 10"
                  strokeLinecap="round"
                  fill="none"
                />
                {/* Minimal Bauhaus Geometric Accent Dots */}
                <Circle cx={275} cy={135} r={10} fill={colors.brand.mustard} opacity={0.45} />
                <Circle cx={42} cy={320} r={12} fill={colors.brand.vermilion} opacity={0.35} />
                <Circle cx={278} cy={510} r={9} fill={colors.brand.cobalt} opacity={0.35} />
              </Svg>
            </View>

            {/* Noodle Cheerleader tucked beside the path */}
            <View style={styles.noodleFloater}>
              <NoodleBadge size={66} />
              <View style={styles.speechBubble}>
                <AppText variant="caption" tone="primary">
                  {currentStage
                    ? `Stage ${currentStage.stage_number} is up!`
                    : 'All stages cleared!'}
                </AppText>
              </View>
            </View>

            {/* Stage Medallions */}
            {stages.map((stage, index) => {
              const align = NODE_ALIGNMENTS[index % NODE_ALIGNMENTS.length];
              const pillarColor = PILLAR_COLORS[stage.pillar];
              const isCompleted = stage.status === 'completed';
              const isCurrent = stage.status === 'current';
              const isProLocked = stage.status === 'pro_locked';
              const isLocked = stage.status === 'locked' || isProLocked;
              const stars = getStars(stage.best_score);

              return (
                <View
                  key={stage.stage_number}
                  style={[
                    styles.nodeRow,
                    align === 'left' && styles.alignLeft,
                    align === 'right' && styles.alignRight,
                    align === 'center' && styles.alignCenter,
                  ]}
                >
                  <Pressable
                    onPress={() => handleStagePress(stage)}
                    disabled={stage.status === 'locked'}
                    accessibilityRole="button"
                    accessibilityLabel={`Stage ${stage.stage_number}: ${stage.title}`}
                    style={({ pressed }) => [
                      styles.medallionWrap,
                      pressed && stage.status !== 'locked' && styles.pressed,
                    ]}
                  >
                    {/* 3-Star Mastery Row */}
                    <View style={styles.starsRow}>
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          size={15}
                          color={
                            n <= stars ? colors.brand.mustard : colors.border.default
                          }
                          fill={
                            n <= stars ? colors.brand.mustard : 'transparent'
                          }
                          strokeWidth={2.2}
                        />
                      ))}
                    </View>

                    {/* Outer Ring for Current Active Stage */}
                    <View
                      style={[
                        styles.medallionRing,
                        isCurrent && styles.medallionRingActive,
                      ]}
                    >
                      <View
                        style={[
                          styles.medallionCircle,
                          {
                            backgroundColor: isLocked
                              ? colors.brand.stone
                              : isCompleted
                                ? colors.feedback.success
                                : pillarColor,
                          },
                        ]}
                      >
                        {isCompleted ? (
                          <Check
                            size={28}
                            color={colors.text.inverse}
                            strokeWidth={3}
                          />
                        ) : isLocked ? (
                          <Lock
                            size={24}
                            color={colors.text.muted}
                            strokeWidth={2.2}
                          />
                        ) : (
                          <Play
                            size={26}
                            color={
                              stage.pillar === 'logic'
                                ? colors.brand.ink
                                : colors.text.inverse
                            }
                            strokeWidth={2.5}
                          />
                        )}
                      </View>
                    </View>

                    {/* Compact Editorial Stage Label */}
                    <View style={styles.nodeLabelCard}>
                      <AppText
                        variant="label"
                        style={{
                          color: isLocked ? colors.text.muted : pillarColor,
                        }}
                      >
                        STAGE {stage.stage_number}
                        {isProLocked ? ' · PRO' : ''}
                      </AppText>
                      <AppText
                        variant="caption"
                        tone={isLocked ? 'muted' : 'primary'}
                        style={styles.nodeTitle}
                        numberOfLines={2}
                      >
                        {stage.title}
                      </AppText>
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
    paddingTop: spacing.sm,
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
    gap: spacing.xs,
  },
  metricChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.background.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  planChip: {
    backgroundColor: colors.brand.mustard,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  planChipPro: {
    backgroundColor: colors.brand.cobalt,
  },
  sectionBanner: {
    backgroundColor: colors.brand.cobalt,
    borderRadius: radius.lg,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  sectionBannerCopy: {
    flex: 1,
    gap: 3,
  },
  bannerEyebrow: {
    color: colors.brand.mustard,
  },
  bannerSub: {
    color: colors.interactive.primarySubtle,
  },
  bannerRightCircle: {
    width: 52,
    height: 52,
    borderRadius: radius.full,
    backgroundColor: colors.brand.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paywallBanner: {
    gap: spacing.md,
  },
  paywallRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  loadingBox: {
    paddingVertical: spacing['3xl'],
    alignItems: 'center',
  },
  errorBox: {
    gap: spacing.md,
  },
  mapCanvas: {
    position: 'relative',
    paddingVertical: spacing.sm,
    gap: spacing.xl,
  },
  svgRoadLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  noodleFloater: {
    position: 'absolute',
    right: 4,
    top: 168,
    alignItems: 'center',
    gap: 4,
    zIndex: 2,
  },
  speechBubble: {
    backgroundColor: colors.background.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.md,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  nodeRow: {
    width: '100%',
    zIndex: 3,
  },
  alignCenter: {
    alignItems: 'center',
  },
  alignLeft: {
    alignItems: 'flex-start',
    paddingLeft: 18,
  },
  alignRight: {
    alignItems: 'flex-end',
    paddingRight: 18,
  },
  medallionWrap: {
    alignItems: 'center',
    gap: 6,
    width: 150,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  starsRow: {
    flexDirection: 'row',
    gap: 4,
  },
  medallionRing: {
    padding: 5,
    borderRadius: radius.full,
    borderWidth: 3,
    borderColor: 'transparent',
  },
  medallionRingActive: {
    borderColor: colors.brand.cobalt,
    backgroundColor: colors.background.primary,
  },
  medallionCircle: {
    width: 72,
    height: 72,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.brand.ink,
  },
  nodeLabelCard: {
    backgroundColor: colors.background.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
    width: '100%',
  },
  nodeTitle: {
    textAlign: 'center',
    marginTop: 2,
  },
});
