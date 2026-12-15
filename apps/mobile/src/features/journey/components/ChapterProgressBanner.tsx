import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Star } from 'lucide-react-native';

import { AppText, ProgressBar } from '@/components';
import { colors, radius, spacing, useResponsiveLayout } from '@/theme';

interface ChapterProgressBannerProps {
  completedCount: number;
  totalCount: number;
  earnedStars?: number;
  maxStars?: number;
  subCopy?: string;
}

/**
 * Responsive 2-tier Bauhaus editorial chapter card with zero-overflow badges
 * and compact progress feedback.
 */
export function ChapterProgressBanner({
  completedCount,
  totalCount,
  earnedStars = 0,
  maxStars = 0,
  subCopy,
}: ChapterProgressBannerProps) {
  const { screenPaddingX, dashboardColumnStyle } = useResponsiveLayout();
  const safeTotal = Math.max(1, totalCount);
  const progress = completedCount / safeTotal;

  return (
    <View style={[styles.outer, { paddingHorizontal: screenPaddingX }]}>
      <View style={[styles.card, dashboardColumnStyle]}>
        <View style={styles.topRow}>
          <View style={styles.chapterPill}>
            <AppText variant="label" tone="cobalt" style={styles.chapterPillText}>
              CHAPTER 01
            </AppText>
          </View>

          <View style={styles.metricsRow}>
            {maxStars > 0 ? (
              <View style={styles.starPill}>
                <Star
                  size={12}
                  color="#B88414"
                  fill={colors.brand.mustard}
                  strokeWidth={2}
                />
                <AppText variant="caption" tone="primary" style={styles.tabular}>
                  {earnedStars}/{maxStars}
                </AppText>
              </View>
            ) : null}

            <View style={styles.countPill}>
              <AppText variant="caption" tone="primary" style={styles.tabular}>
                {completedCount}/{safeTotal} stages
              </AppText>
            </View>
          </View>
        </View>

        <AppText variant="cardHeading" tone="primary" style={styles.titleText}>
          The Awakening
        </AppText>

        <ProgressBar progress={progress} height={7} />

        {subCopy ? (
          <AppText variant="supporting" tone="secondary" style={styles.subCopy}>
            {subCopy}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  card: {
    backgroundColor: colors.background.surface,
    borderWidth: 1,
    borderColor: colors.map.headerBorder,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    gap: spacing.xs,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  chapterPill: {
    backgroundColor: colors.interactive.primarySubtle,
    borderRadius: radius.full,
    paddingHorizontal: 9,
    paddingVertical: 3,
    flexShrink: 0,
  },
  chapterPillText: {
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.6,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  starPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FBF2DB',
    borderRadius: radius.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  countPill: {
    backgroundColor: colors.background.primary,
    borderRadius: radius.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  tabular: {
    fontSize: 12,
    lineHeight: 15,
    fontVariant: ['tabular-nums'],
  },
  titleText: {
    fontWeight: '700',
    marginTop: 2,
  },
  subCopy: {
    fontSize: 13,
    lineHeight: 18,
    flexShrink: 1,
  },
});
