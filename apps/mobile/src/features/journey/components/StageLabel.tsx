import React from 'react';
import { StyleSheet, View } from 'react-native';

import { StageStatus } from '@/api/client';
import { AppText } from '@/components';
import { colors, radius, spacing } from '@/theme';

interface StageLabelProps {
  stageNumber: number;
  shortTitle: string;
  status: StageStatus;
}

export function StageLabel({ stageNumber, shortTitle, status }: StageLabelProps) {
  const isLocked = status === 'locked' || status === 'pro_locked';
  const eyebrow = `STAGE 0${stageNumber}${status === 'pro_locked' ? ' · PRO' : ''}`;

  return (
    <View style={styles.container} pointerEvents="none">
      <View style={styles.haloPill}>
        <AppText
          variant="label"
          style={[
            styles.eyebrow,
            {
              color: isLocked ? colors.text.muted : colors.brand.cobalt,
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
    alignItems: 'center',
    marginTop: 7,
    maxWidth: 152,
  },
  haloPill: {
    backgroundColor: colors.map.labelHalo,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    alignItems: 'center',
  },
  eyebrow: {
    fontSize: 10,
    lineHeight: 13,
    letterSpacing: 0.6,
  },
  title: {
    fontSize: 15,
    lineHeight: 19,
    fontWeight: '700',
    textAlign: 'center',
  },
});
