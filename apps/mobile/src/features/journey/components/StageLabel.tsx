import React from 'react';
import { StyleSheet, View } from 'react-native';

import { StageStatus } from '@/api/client';
import { AppText } from '@/components';
import { colors, radius, spacing } from '@/theme';
import { LabelAnchor } from '../journeyLayout';

interface StageLabelProps {
  stageNumber: number;
  shortTitle: string;
  status: StageStatus;
  anchor: LabelAnchor;
}

/**
 * Layer 7: Compact editorial stage label positioned strictly off the active road
 * using layout coordinates from computeJourneyLayout (never clips screen edges).
 */
export function StageLabel({
  stageNumber,
  shortTitle,
  status,
  anchor,
}: StageLabelProps) {
  const isLocked = status === 'locked' || status === 'pro_locked';
  const eyebrow = `STAGE 0${stageNumber}${status === 'pro_locked' ? ' · PRO' : ''}`;

  const flexAlign =
    anchor.align === 'left'
      ? 'flex-start'
      : anchor.align === 'right'
        ? 'flex-end'
        : 'center';

  return (
    <View
      pointerEvents="none"
      style={[
        styles.container,
        {
          top: anchor.top,
          left: anchor.left,
          width: anchor.width,
          alignItems: flexAlign,
        },
      ]}
    >
      <View style={[styles.haloPill, { alignItems: flexAlign }]}>
        <AppText
          variant="label"
          numberOfLines={1}
          style={[
            styles.eyebrow,
            {
              color: isLocked ? colors.text.muted : colors.brand.cobalt,
              textAlign: anchor.align,
            },
          ]}
        >
          {eyebrow}
        </AppText>
        <AppText
          variant="button"
          style={[
            styles.title,
            {
              color: isLocked ? colors.text.secondary : colors.brand.ink,
              textAlign: anchor.align,
            },
          ]}
        >
          {shortTitle}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    zIndex: 7,
  },
  haloPill: {
    backgroundColor: colors.map.labelHalo,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    maxWidth: '100%',
  },
  eyebrow: {
    fontSize: 10,
    lineHeight: 13,
    letterSpacing: 0.6,
  },
  title: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
  },
});
