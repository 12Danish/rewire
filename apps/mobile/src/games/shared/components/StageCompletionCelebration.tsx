import React, { useEffect, useRef } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Sparkles } from 'lucide-react-native';

import { AppText, Button, Surface, Wordmark } from '@/components';
import { AchievementBadgeIcon } from '@/features/stats';
import { StageCompletionContract } from '@/games/core';
import { gameAudio } from '@/games/shared/feedback/gameAudio';
import { gameHaptics } from '@/games/shared/feedback/gameHaptics';
import { colors, radius, spacing, useResponsiveLayout } from '@/theme';

import { AnimatedRewardStarsRow } from './AnimatedRewardStar';
import { ConfettiShower } from './ConfettiShower';

const NOODLE_CELEBRATE_IMG = require('../../../../assets/images/noodle-celebrate.png');
const NOODLE_SAD_IMG = require('../../../../assets/images/sad-noodle.png');

interface StageCompletionCelebrationProps {
  contract: StageCompletionContract;
  primaryLabel?: string;
  secondaryLabel?: string;
  onContinue: () => void;
  onReturnToMap: () => void;
  onRetry?: () => void;
  onUpgradePro?: () => void;
}

/**
 * Reusable, game-agnostic celebratory completion poster shared by Circuit
 * and every future Rewire stage (guest and authenticated flows alike).
 */
export function StageCompletionCelebration({
  contract,
  primaryLabel = 'Continue \u2192',
  secondaryLabel = 'Return to map',
  onContinue,
  onReturnToMap,
  onRetry,
  onUpgradePro,
}: StageCompletionCelebrationProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const { isCompactPhone, isTablet, screenPaddingX, formColumnStyle } =
    useResponsiveLayout();
  const mascotSize = isTablet ? 186 : isCompactPhone ? 132 : 158;
  const starSize = isTablet ? 72 : isCompactPhone ? 54 : 64;
  const passed = contract.earnedStars > 0;
  const firedRef = useRef(false);

  const heroOpacity = useSharedValue(reducedMotion ? 1 : 0);
  const heroScale = useSharedValue(reducedMotion ? 1 : 0.86);

  useEffect(() => {
    if (firedRef.current) return;
    firedRef.current = true;

    if (passed) {
      gameAudio.play('confetti_burst');
      gameHaptics.trigger('success', reducedMotion);
    } else {
      gameHaptics.trigger('light_impact', reducedMotion);
    }

    if (!reducedMotion) {
      heroOpacity.value = withTiming(1, { duration: 240 });
      heroScale.value = withSpring(1, { damping: 12, stiffness: 190, mass: 0.85 });
    }
  }, [passed, reducedMotion, heroOpacity, heroScale]);

  const heroAnimStyle = useAnimatedStyle(() => ({
    opacity: heroOpacity.value,
    transform: [{ scale: heroScale.value }],
  }));

  const contributions = contract.skillContributions ?? [];
  const maxContribution = Math.max(1, ...contributions.map((c) => c.points));
  const newlyUnlocked = contract.newlyUnlockedAchievements ?? [];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ConfettiShower active={passed} />

      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingHorizontal: screenPaddingX },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.column, formColumnStyle]}>
          <View style={styles.topRow}>
            <Wordmark size="standard" />
            <View style={passed ? styles.completePill : styles.retryPill}>
              <AppText variant="label" tone="inverse">
                {passed ? `${contract.stageLabel} COMPLETE` : 'TRY AGAIN'}
              </AppText>
            </View>
          </View>

          <View style={styles.body}>
            <Animated.View style={[styles.heroBlock, heroAnimStyle]}>
              <Image
                source={passed ? NOODLE_CELEBRATE_IMG : NOODLE_SAD_IMG}
                style={{ width: mascotSize, height: mascotSize }}
                resizeMode="contain"
                accessibilityLabel={
                  passed ? 'Noodle mascot celebrating' : 'Sad Noodle mascot'
                }
              />
              <AnimatedRewardStarsRow
                stars={contract.earnedStars}
                maxStars={contract.maxStars}
                size={starSize}
                animate={passed}
              />
            </Animated.View>

          <View style={styles.headlineWrap}>
            <AppText variant="pageHeading" style={styles.centerText}>
              {contract.headline}
            </AppText>
            {contract.subtitle ? (
              <AppText
                variant="body"
                tone="secondary"
                style={[styles.centerText, styles.subtitle]}
              >
                {contract.subtitle}
              </AppText>
            ) : null}
          </View>

          {/* Compact XP & Performance Metrics Card */}
          <Surface tone="surface" style={styles.metricsCard}>
            <View style={styles.xpBanner}>
              <AppText
                variant="stat"
                tone={passed ? 'cobalt' : 'muted'}
                style={styles.xpValue}
              >
                +{contract.earnedXp} XP
              </AppText>
              {contract.cognitivePointsEarned !== undefined &&
              contract.cognitivePointsEarned > 0 ? (
                <View style={styles.cogPill}>
                  <AppText variant="caption" tone="cobalt" style={styles.cogPillText}>
                    +{contract.cognitivePointsEarned} cognitive pts
                  </AppText>
                </View>
              ) : null}
            </View>

            {contract.metrics.length > 0 ? (
              <View style={styles.metricsRow}>
                {contract.metrics.map((metric, idx) => (
                  <React.Fragment key={metric.label}>
                    {idx > 0 ? <View style={styles.metricDivider} /> : null}
                    <View style={styles.metricCell}>
                      <AppText
                        variant="cardHeading"
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        style={styles.metricValue}
                      >
                        {metric.value}
                      </AppText>
                      <AppText
                        variant="caption"
                        tone="muted"
                        style={styles.metricLabel}
                      >
                        {metric.label}
                      </AppText>
                    </View>
                  </React.Fragment>
                ))}
              </View>
            ) : null}

            {contract.isProvisional ? (
              <AppText variant="caption" tone="muted" style={styles.provisionalNote}>
                Saved on this device. Sign in on the next step to sync your XP.
              </AppText>
            ) : null}
          </Surface>

          {/* Skills trained breakdown (authenticated runs with new points) */}
          {contributions.length > 0 ? (
            <Surface tone="surface" style={styles.skillsCard}>
              <View style={styles.skillsHeader}>
                <AppText variant="label" tone="cobalt">
                  SKILLS TRAINED
                </AppText>
                <AppText variant="caption" tone="muted">
                  Added to your profile
                </AppText>
              </View>
              <View style={styles.skillsList}>
                {contributions.map((item) => {
                  const pct = Math.round(
                    Math.max(0.18, item.points / maxContribution) * 100
                  );
                  return (
                    <View key={item.dimension} style={styles.skillItem}>
                      <View style={styles.skillTop}>
                        <AppText variant="supporting" style={styles.boldText}>
                          {item.name}
                        </AppText>
                        <AppText variant="supporting" tone="cobalt">
                          +{item.points} pts
                        </AppText>
                      </View>
                      <View style={styles.skillTrack}>
                        <View style={[styles.skillFill, { width: `${pct}%` }]} />
                      </View>
                    </View>
                  );
                })}
              </View>
            </Surface>
          ) : passed && contract.isReplayWithoutGain ? (
            <Surface tone="stone" style={styles.replayBanner}>
              <AppText variant="supporting" tone="secondary">
                Replay complete. Beat your best star rating on this stage to earn additional cognitive training points.
              </AppText>
            </Surface>
          ) : null}

          {/* Newly unlocked achievements */}
          {newlyUnlocked.length > 0 ? (
            <Surface tone="surface" style={styles.unlockCard}>
              <View style={styles.unlockHeader}>
                <Sparkles size={16} color={colors.brand.cobalt} />
                <AppText variant="label" tone="cobalt">
                  {newlyUnlocked.length === 1
                    ? 'ACHIEVEMENT UNLOCKED'
                    : `${newlyUnlocked.length} ACHIEVEMENTS UNLOCKED`}
                </AppText>
              </View>
              {newlyUnlocked.map((badge) => (
                <View key={badge.id} style={styles.unlockRow}>
                  <AchievementBadgeIcon
                    iconKey={badge.icon_key}
                    unlocked
                    size={40}
                  />
                  <View style={styles.unlockCopy}>
                    <AppText variant="supporting" style={styles.boldText}>
                      {badge.name}
                    </AppText>
                    <AppText variant="caption" tone="secondary">
                      {badge.description}
                    </AppText>
                  </View>
                </View>
              ))}
            </Surface>
          ) : null}

          {/* Post-Stage-2 paywall teaser */}
          {passed && contract.shouldShowPaywall ? (
            <Surface tone="stone" style={styles.paywallTeaser}>
              <AppText variant="label" tone="cobalt">
                FREE STAGES COMPLETED
              </AppText>
              <AppText variant="cardHeading">
                Ready for the rest of your path?
              </AppText>
              <AppText variant="supporting" tone="secondary">
                Unlock Stages 3 and beyond forever for a one-time $29.
              </AppText>
            </Surface>
          ) : null}
        </View>

        <View style={styles.footer}>
          {!passed && onRetry ? (
            <>
              <Button
                label={`Try Stage ${contract.stageNumber} again`}
                onPress={() => {
                  gameAudio.play('ui_tap');
                  onRetry();
                }}
              />
              <Button
                label={secondaryLabel}
                variant="secondary"
                onPress={() => {
                  gameAudio.play('ui_tap');
                  onReturnToMap();
                }}
              />
            </>
          ) : passed && contract.shouldShowPaywall && onUpgradePro ? (
            <>
              <Button
                label="Unlock Lifetime Pro ($29)"
                onPress={() => {
                  gameAudio.play('ui_tap');
                  onUpgradePro();
                }}
              />
              <Button
                label={secondaryLabel}
                variant="secondary"
                onPress={() => {
                  gameAudio.play('ui_tap');
                  onReturnToMap();
                }}
              />
            </>
          ) : (
            <>
              <Button
                label={primaryLabel}
                onPress={() => {
                  gameAudio.play('ui_tap');
                  onContinue();
                }}
              />
              <Button
                label={secondaryLabel}
                variant="secondary"
                onPress={() => {
                  gameAudio.play('ui_tap');
                  onReturnToMap();
                }}
              />
            </>
          )}
        </View>
        </View>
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
    paddingTop: spacing.base,
    paddingBottom: spacing['2xl'],
  },
  column: {
    flexGrow: 1,
    justifyContent: 'space-between',
    gap: spacing.lg,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  completePill: {
    backgroundColor: colors.feedback.success,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  retryPill: {
    backgroundColor: colors.feedback.error,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  body: {
    gap: spacing.base,
  },
  heroBlock: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  headlineWrap: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  centerText: {
    textAlign: 'center',
  },
  subtitle: {
    maxWidth: 360,
  },
  metricsCard: {
    gap: spacing.md,
  },
  xpBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  xpValue: {
    fontVariant: ['tabular-nums'],
  },
  cogPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.interactive.primarySubtle,
  },
  cogPillText: {
    fontWeight: '600',
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border.default,
  },
  metricCell: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 6,
    gap: 4,
  },
  metricValue: {
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  metricLabel: {
    textAlign: 'center',
  },
  metricDivider: {
    width: 1,
    alignSelf: 'stretch',
    marginVertical: 4,
    backgroundColor: colors.border.default,
  },
  provisionalNote: {
    textAlign: 'center',
  },
  skillsCard: {
    gap: spacing.md,
  },
  skillsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  skillsList: {
    gap: spacing.sm,
  },
  skillItem: {
    gap: 4,
  },
  skillTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  boldText: {
    fontWeight: '700',
    color: colors.text.primary,
  },
  skillTrack: {
    height: 6,
    borderRadius: radius.full,
    backgroundColor: colors.background.secondary,
    overflow: 'hidden',
  },
  skillFill: {
    height: 6,
    borderRadius: radius.full,
    backgroundColor: colors.brand.cobalt,
  },
  replayBanner: {
    padding: spacing.base,
  },
  unlockCard: {
    gap: spacing.sm,
    borderColor: colors.brand.cobalt,
  },
  unlockHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  unlockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  unlockCopy: {
    flex: 1,
    gap: 2,
  },
  paywallTeaser: {
    gap: spacing.xs,
  },
  footer: {
    gap: spacing.sm,
  },
});
