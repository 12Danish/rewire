import React from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, ProgressBar } from '@/components';
import { colors, layout, radius, spacing } from '@/theme';

interface ChapterProgressBannerProps {
  completedCount: number;
  totalCount: number;
  subCopy?: string;
}

/**
 * Compact editorial chapter strip that communicates real stage progression
 * without dominating the initial viewport height.
 */
export function ChapterProgressBanner({
  completedCount,
  totalCount,
  subCopy,
}: ChapterProgressBannerProps) {
  const safeTotal = Math.max(1, totalCount);
  const progress = completedCount / safeTotal;

  return (
    <View style={styles.outer}>
      <View style={styles.card}>
        <View style={styles.topRow}>
          <AppText variant="label" tone="cobalt" style={styles.eyebrow}>
            CHAPTER 01 · THE AWAKENING
          </AppText>
          <AppText variant="caption" tone="primary" style={styles.countText}>
            {completedCount} of {safeTotal} complete
          </AppText>
        </View>

        <ProgressBar progress={progress} height={6} />

        {subCopy ? (
          <AppText variant="caption" tone="secondary">
            {subCopy}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    paddingHorizontal: layout.screenPaddingX,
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
  eyebrow: {
    letterSpacing: 0.6,
  },
  countText: {
    fontVariant: ['tabular-nums'],
  },
});
