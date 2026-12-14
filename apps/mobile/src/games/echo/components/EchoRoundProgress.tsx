import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Check, X } from 'lucide-react-native';

import { AppText } from '@/components';
import { colors, radius, spacing } from '@/theme';
import { EchoRoundResult } from '../engine/types';

interface EchoRoundProgressProps {
  totalRounds: number;
  currentRoundIndex: number;
  roundResults: readonly EchoRoundResult[];
}

/**
 * Compact 3-round progress strip shown above the constellation board.
 * Clearly distinguishes restored rounds (pink/cobalt check), missed rounds
 * (calm muted stone), and the active round.
 */
export const EchoRoundProgress = React.memo(function EchoRoundProgress({
  totalRounds,
  currentRoundIndex,
  roundResults,
}: EchoRoundProgressProps) {
  return (
    <View
      style={styles.row}
      accessibilityRole="summary"
      accessibilityLabel={`Round ${Math.min(currentRoundIndex + 1, totalRounds)} of ${totalRounds}`}
    >
      {Array.from({ length: totalRounds }, (_, idx) => {
        const result = roundResults.find((r) => r.roundIndex === idx);
        const isCurrent = !result && idx === currentRoundIndex;
        const isRestored = result?.status === 'restored';
        const isMissed = result?.status === 'missed';

        return (
          <View
            key={idx}
            style={[
              styles.pill,
              isCurrent && styles.pillCurrent,
              isRestored && styles.pillRestored,
              isMissed && styles.pillMissed,
            ]}
          >
            {isRestored ? (
              <Check size={12} color={colors.text.inverse} strokeWidth={3} />
            ) : isMissed ? (
              <X size={12} color={colors.text.muted} strokeWidth={2.5} />
            ) : (
              <View
                style={[
                  styles.dot,
                  isCurrent && styles.dotCurrent,
                ]}
              />
            )}
            <AppText
              variant="caption"
              style={[
                styles.label,
                isCurrent && styles.labelCurrent,
                isRestored && styles.labelRestored,
                isMissed && styles.labelMissed,
              ]}
            >
              {idx + 1}
            </AppText>
          </View>
        );
      })}
    </View>
  );
});

interface EchoRecallDotsProps {
  expectedCount: number;
  recalledCount: number;
  isError?: boolean;
}

/**
 * Minimal per-round node counter below the constellation board.
 * Fills one pink pip for each accepted node without leaking target positions.
 */
export const EchoRecallDots = React.memo(function EchoRecallDots({
  expectedCount,
  recalledCount,
  isError = false,
}: EchoRecallDotsProps) {
  return (
    <View
      style={styles.dotsRow}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: expectedCount, now: recalledCount }}
      accessibilityLabel={`${recalledCount} of ${expectedCount} nodes recalled`}
    >
      {Array.from({ length: expectedCount }, (_, idx) => {
        const filled = idx < recalledCount;
        const errSlot = isError && idx === recalledCount;
        return (
          <View
            key={idx}
            style={[
              styles.pip,
              filled && styles.pipFilled,
              errSlot && styles.pipError,
            ]}
          />
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    minWidth: 50,
    height: 28,
    paddingHorizontal: 10,
    borderRadius: radius.full,
    backgroundColor: colors.background.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  pillCurrent: {
    backgroundColor: colors.neural.subtle,
    borderColor: colors.neural.active,
    borderWidth: 1.5,
  },
  pillRestored: {
    backgroundColor: colors.brand.cobalt,
    borderColor: colors.brand.cobalt,
  },
  pillMissed: {
    backgroundColor: colors.brand.stone,
    borderColor: colors.border.default,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.border.default,
  },
  dotCurrent: {
    backgroundColor: colors.neural.active,
  },
  label: {
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    color: colors.text.muted,
  },
  labelCurrent: {
    color: colors.brand.ink,
  },
  labelRestored: {
    color: colors.text.inverse,
  },
  labelMissed: {
    color: colors.text.muted,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 16,
  },
  pip: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.background.surface,
    borderWidth: 1.5,
    borderColor: colors.border.default,
  },
  pipFilled: {
    backgroundColor: colors.neural.active,
    borderColor: colors.neural.active,
  },
  pipError: {
    backgroundColor: colors.brand.vermilion,
    borderColor: colors.brand.vermilion,
  },
});
