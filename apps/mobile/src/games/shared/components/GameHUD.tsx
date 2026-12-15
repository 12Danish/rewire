import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Clock, RotateCw, Zap } from 'lucide-react-native';

import { AppText } from '@/components';
import { formatElapsedClock } from '@/games/core';
import { colors, radius, spacing } from '@/theme';

interface GameHUDProps {
  moves: number;
  getElapsedMs: () => number;
  timerActive: boolean;
  energizedCount: number;
  totalTiles: number;
  solved: boolean;
}

/**
 * Isolated gameplay HUD leaf component.
 * Hosts its own 1Hz upward timer interval so ticking every second NEVER re-renders
 * the CircuitBoard or individual tile components.
 */
export const GameHUD = React.memo(function GameHUD({
  moves,
  getElapsedMs,
  timerActive,
  energizedCount,
  totalTiles,
  solved,
}: GameHUDProps) {
  const [displayTime, setDisplayTime] = useState(() =>
    formatElapsedClock(getElapsedMs())
  );

  useEffect(() => {
    setDisplayTime(formatElapsedClock(getElapsedMs()));
    if (!timerActive) return;

    const interval = setInterval(() => {
      setDisplayTime(formatElapsedClock(getElapsedMs()));
    }, 500);

    return () => clearInterval(interval);
  }, [timerActive, getElapsedMs]);

  return (
    <View style={styles.row} accessibilityRole="summary">
      <View
        style={styles.pill}
        accessibilityLabel={`${moves} ${moves === 1 ? 'move' : 'moves'}`}
      >
        <RotateCw size={14} color={colors.brand.cobalt} strokeWidth={2.3} />
        <AppText variant="supporting" style={styles.value}>
          {moves}
        </AppText>
        <AppText variant="caption" tone="muted">
          {moves === 1 ? 'move' : 'moves'}
        </AppText>
      </View>

      <View style={styles.pill} accessibilityLabel={`Elapsed time ${displayTime}`}>
        <Clock size={14} color={colors.text.secondary} strokeWidth={2.2} />
        <AppText variant="supporting" style={styles.value}>
          {displayTime}
        </AppText>
      </View>

      <View
        style={[styles.pill, solved && styles.pillSolved]}
        accessibilityLabel={
          solved
            ? 'Circuit connected'
            : `${energizedCount} of ${totalTiles} tiles powered`
        }
      >
        <Zap
          size={14}
          color={solved ? '#9A6F0A' : colors.brand.mustard}
          fill={solved ? colors.brand.mustard : 'transparent'}
          strokeWidth={2.3}
        />
        <AppText
          variant="caption"
          tone={solved ? 'primary' : 'secondary'}
          style={styles.statusText}
        >
          {solved ? 'Connected' : `${energizedCount} lit`}
        </AppText>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.background.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  pillSolved: {
    backgroundColor: '#FBF2DB',
    borderColor: colors.brand.mustard,
  },
  value: {
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    color: colors.text.primary,
  },
  statusText: {
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});
