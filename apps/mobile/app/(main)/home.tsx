import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import {
  ActivityIndicator,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Navigation } from 'lucide-react-native';

import { StageNode } from '@/api/client';
import { AppText, Button, Surface } from '@/components';
import {
  ChapterProgressBanner,
  JourneyCanvas,
  JourneyHeader,
  JourneyLayout,
  StagePreviewSheet,
  getStars,
} from '@/features/journey';
import { NoodleBadge } from '@/illustrations';
import { triggerLightHaptic, triggerSelectionHaptic } from '@/lib/haptics';
import { soundController } from '@/lib/soundController';
import { useAuthStore } from '@/store/authStore';
import { useOnboardingStore } from '@/store/onboardingStore';
import { useProgressStore } from '@/store/progressStore';
import { colors, radius, spacing, useResponsiveLayout } from '@/theme';

const EMPTY_STAGES: StageNode[] = [];

export default function JourneyMapScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const guestResultJson = useOnboardingStore((s) => s.guestResultJson);
  const guestResultSynced = useOnboardingStore((s) => s.guestResultSynced);
  const syncPendingGuestResult = useOnboardingStore((s) => s.syncPendingGuestResult);

  const timeline = useProgressStore((s) => s.timeline);
  const pendingCelebration = useProgressStore((s) => s.pendingCelebration);
  const consumeCelebration = useProgressStore((s) => s.consumeCelebration);
  const loading = useProgressStore((s) => s.loading);
  const error = useProgressStore((s) => s.error);
  const loadTimeline = useProgressStore((s) => s.loadTimeline);

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const hasAutoScrolledRef = useRef(false);
  const celebrationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { width: winWidth, height: winHeight, screenPaddingX, dashboardColumnStyle } =
    useResponsiveLayout();

  const [containerWidth, setContainerWidth] = useState(winWidth);
  const [viewportHeight, setViewportHeight] = useState(winHeight * 0.72);
  const [canvasOffsetY, setCanvasOffsetY] = useState(96);
  const scrollYRef = useRef(0);
  const [showReturnButton, setShowReturnButton] = useState(false);
  const [worldLayout, setWorldLayout] = useState<JourneyLayout | null>(null);
  const [selectedStage, setSelectedStage] = useState<StageNode | null>(null);

  const userId = user?.id ?? null;

  useEffect(() => {
    void soundController.preloadCues(['button_tap', 'exercise_complete']);
    return () => {
      if (celebrationTimerRef.current) {
        clearTimeout(celebrationTimerRef.current);
      }
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!userId) return;
      void (async () => {
        if (token && guestResultJson && !guestResultSynced) {
          await syncPendingGuestResult(token);
        }
        await loadTimeline();
      })();
    }, [userId, token, guestResultJson, guestResultSynced, syncPendingGuestResult, loadTimeline])
  );

  const stages = timeline?.stages ?? EMPTY_STAGES;
  const currentStage = stages.find((s) => s.status === 'current');

  // Auto-position returning users or run coordinated celebration scroll
  useEffect(() => {
    if (!worldLayout || worldLayout.nodes.length === 0) return;

    if (pendingCelebration) {
      const completedNode = worldLayout.nodes.find(
        (n) => n.stage.stage_number === pendingCelebration.stageNumber
      );
      const nextNode = worldLayout.nodes.find((n) => n.stage.status === 'current');

      if (completedNode) {
        const startY = Math.max(0, canvasOffsetY + completedNode.cy - viewportHeight * 0.42);
        scrollRef.current?.scrollTo({ y: startY, animated: false });
      }

      if (nextNode) {
        celebrationTimerRef.current = setTimeout(() => {
          const targetY = Math.max(0, canvasOffsetY + nextNode.cy - viewportHeight * 0.45);
          scrollRef.current?.scrollTo({ y: targetY, animated: true });
        }, 1050);
      }

      hasAutoScrolledRef.current = true;
      return;
    }

    if (!hasAutoScrolledRef.current) {
      hasAutoScrolledRef.current = true;
      const activeNode = worldLayout.nodes.find((n) => n.stage.status === 'current');
      if (activeNode && activeNode.stage.stage_number >= 2) {
        const targetY = Math.max(
          0,
          canvasOffsetY + activeNode.cy - viewportHeight * 0.45
        );
        requestAnimationFrame(() => {
          scrollRef.current?.scrollTo({ y: targetY, animated: false });
        });
      }
    }
  }, [worldLayout, pendingCelebration, canvasOffsetY, viewportHeight]);

  // Scroll position stays in a ref: the screen re-renders only when the pill toggles
  const updateReturnButton = useCallback(() => {
    const isOutsideViewport = () => {
      if (!worldLayout || !currentStage) return false;
      const node = worldLayout.nodes.find(
        (n) => n.stage.stage_number === currentStage.stage_number
      );
      if (!node) return false;
      const absY = canvasOffsetY + node.cy;
      // Show Return pill only when active node is well outside the viewport
      const scrollY = scrollYRef.current;
      return absY < scrollY + 20 || absY > scrollY + viewportHeight - 16;
    };
    setShowReturnButton(isOutsideViewport());
  }, [worldLayout, currentStage, canvasOffsetY, viewportHeight]);

  useLayoutEffect(() => {
    updateReturnButton();
  }, [updateReturnButton]);

  if (!user) {
    return <Redirect href="/" />;
  }

  if (!user.has_completed_diagnostic) {
    return <Redirect href="/(onboarding)/diagnostic" />;
  }

  const isPro = Boolean(timeline?.is_lifetime_pro || user.is_lifetime_pro);
  const completedCount = timeline?.completed_stages_count ?? 0;
  const totalCount = stages.length || 5;
  const earnedStarsTotal = stages.reduce(
    (sum, s) => sum + (s.status === 'completed' ? getStars(s.best_score) : 0),
    0
  );
  const maxStarsTotal = totalCount * 3;

  const handleStagePress = (stage: StageNode) => {
    soundController.play('button_tap');
    if (isPro && stage.stage_number >= 3) {
      void triggerSelectionHaptic();
      router.push(`/exercise/${stage.stage_number}`);
      return;
    }
    if (stage.status === 'locked' || stage.status === 'pro_locked') {
      void triggerLightHaptic();
    } else {
      void triggerSelectionHaptic();
    }
    setSelectedStage(stage);
  };

  const handleReturnToCurrent = () => {
    if (!worldLayout || !currentStage) return;
    const node = worldLayout.nodes.find(
      (n) => n.stage.stage_number === currentStage.stage_number
    );
    if (!node) return;
    soundController.play('button_tap');
    void triggerSelectionHaptic();
    const targetY = Math.max(0, canvasOffsetY + node.cy - viewportHeight * 0.44);
    scrollRef.current?.scrollTo({ y: targetY, animated: true });
  };

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollYRef.current = event.nativeEvent.contentOffset.y;
    updateReturnButton();
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Persistent 3-Element Game Header Outside ScrollView */}
      <JourneyHeader
        xp={timeline?.clarity_points ?? user.clarity_points}
        streakDays={timeline?.streak_days ?? user.streak_days}
      />

      <View
        style={styles.scrollHost}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          if (width > 0) {
            setContainerWidth((prev) =>
              Math.abs(prev - width) >= 1 ? width : prev
            );
          }
          if (height > 0) {
            setViewportHeight((prev) =>
              Math.abs(prev - height) >= 1 ? height : prev
            );
          }
        }}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          onScroll={handleScroll}
          scrollEventThrottle={32}
        >
          {/* Clean Chapter Progress Card (no Pro promo text) */}
          <ChapterProgressBanner
            completedCount={completedCount}
            totalCount={totalCount}
            earnedStars={earnedStarsTotal}
            maxStars={maxStarsTotal}
          />

          {/* Compact Post-Stage-2 Lifetime Pro Nudge */}
          {timeline?.should_show_paywall ? (
            <View style={[styles.paywallWrap, { paddingHorizontal: screenPaddingX }]}>
              <Surface tone="stone" style={[styles.paywallBanner, dashboardColumnStyle]}>
                <View style={styles.paywallRow}>
                  <NoodleBadge size={54} />
                  <View style={styles.flex}>
                    <AppText variant="label" tone="cobalt">
                      KEEP YOUR MOMENTUM
                    </AppText>
                    <AppText variant="cardHeading">
                      Unlock Stages 3 and beyond forever for a one-time $29.
                    </AppText>
                  </View>
                </View>
                <Button
                  label="Unlock Lifetime Pro ($29)"
                  onPress={() => router.push('/paywall')}
                />
              </Surface>
            </View>
          ) : null}

          {/* Continuous Illustrated World & Road Canvas */}
          {loading && !timeline ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={colors.brand.cobalt} />
            </View>
          ) : error && !timeline ? (
            <View style={[styles.errorWrap, { paddingHorizontal: screenPaddingX }]}>
              <Surface tone="surface" style={[styles.errorBox, dashboardColumnStyle]}>
                <AppText variant="body" tone="error">
                  {error}
                </AppText>
                <Button
                  label="Retry"
                  variant="secondary"
                  onPress={() => void loadTimeline()}
                />
              </Surface>
            </View>
          ) : (
            <View
              onLayout={(e) => {
                const nextY = e.nativeEvent.layout.y;
                setCanvasOffsetY((prev) =>
                  Math.abs(prev - nextY) >= 1 ? nextY : prev
                );
              }}
            >
              <JourneyCanvas
                stages={stages}
                availableWidth={containerWidth}
                onStagePress={handleStagePress}
                celebration={pendingCelebration}
                onCelebrationComplete={consumeCelebration}
                onLayoutComputed={setWorldLayout}
                isProUser={isPro}
              />
            </View>
          )}
        </ScrollView>

        {/* Contextual Return-to-Current-Stage Pill */}
        {showReturnButton && currentStage ? (
          <Pressable
            onPress={handleReturnToCurrent}
            accessibilityRole="button"
            accessibilityLabel={`Return to Stage ${currentStage.stage_number}`}
            style={({ pressed }) => [
              styles.returnPill,
              pressed && styles.returnPillPressed,
            ]}
          >
            <Navigation size={13} color={colors.text.inverse} strokeWidth={2.4} />
            <AppText variant="label" tone="inverse" style={styles.returnPillText}>
              Return to Stage {currentStage.stage_number}
            </AppText>
          </Pressable>
        ) : null}
      </View>

      {/* Animated Stage Details Bottom Sheet */}
      <StagePreviewSheet
        stage={selectedStage}
        isProUser={isPro}
        onClose={() => setSelectedStage(null)}
        onStartExercise={(stageNum) => {
          setSelectedStage(null);
          router.push(`/exercise/${stageNum}`);
        }}
        onUnlockPro={() => {
          setSelectedStage(null);
          router.push('/paywall');
        }}
        onGuestAuth={() => {
          setSelectedStage(null);
          router.push('/(auth)/email');
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.map.headerBg,
  },
  flex: {
    flex: 1,
  },
  scrollHost: {
    flex: 1,
    backgroundColor: colors.map.sky,
    position: 'relative',
  },
  scrollContent: {
    paddingBottom: spacing['2xl'],
  },
  paywallWrap: {
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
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
    paddingVertical: spacing['4xl'],
    alignItems: 'center',
  },
  errorWrap: {
    paddingVertical: spacing.xl,
  },
  errorBox: {
    gap: spacing.md,
  },
  returnPill: {
    position: 'absolute',
    bottom: spacing.base,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.brand.cobalt,
    paddingHorizontal: spacing.base,
    paddingVertical: 9,
    borderRadius: radius.full,
    zIndex: 20,
  },
  returnPillPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.97 }],
  },
  returnPillText: {
    letterSpacing: 0.3,
  },
});
