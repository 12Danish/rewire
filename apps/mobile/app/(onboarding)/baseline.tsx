import React from 'react';
import { Redirect, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Button, ProgressBar, Surface, Wordmark } from '@/components';
import { NoodleBadge } from '@/illustrations';
import { useAuthStore } from '@/store/authStore';
import { useProgressStore } from '@/store/progressStore';
import { colors, radius, spacing, useResponsiveLayout } from '@/theme';

export default function BaselineRevealScreen() {
  const router = useRouter();
  const { screenPaddingX, formColumnStyle } = useResponsiveLayout();
  const user = useAuthStore((s) => s.user);
  const diagnostic = useProgressStore((s) => s.diagnostic);

  if (!user) {
    return <Redirect href="/" />;
  }

  const score = diagnostic?.baseline_score ?? 42;
  const pillarLabel = diagnostic?.pillar_label ?? 'Focus & Signal Detection';
  const summary =
    diagnostic?.summary ??
    'Great starting point. Three short stages will noticeably wake up your independent reasoning.';

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingHorizontal: screenPaddingX },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.column, formColumnStyle]}>
          <View style={styles.header}>
          <Wordmark size="standard" />
        </View>

        <View style={styles.content}>
          <View style={styles.noodleHeader}>
            <NoodleBadge size={88} />
            <View style={styles.noodleCopy}>
              <AppText variant="label" tone="cobalt">
                NOODLE’S DIAGNOSTIC
              </AppText>
              <AppText variant="sectionHeading">
                Your starting clarity baseline
              </AppText>
            </View>
          </View>

          <Surface tone="surface" style={styles.scoreCard}>
            <View style={styles.scoreTop}>
              <View>
                <AppText variant="caption" tone="muted">
                  INDEPENDENT CLARITY SCORE
                </AppText>
                <AppText variant="stat" tone="cobalt">
                  {score}%
                </AppText>
              </View>
              <View style={styles.targetPill}>
                <AppText variant="label" tone="primary">
                  3-STAGE TARGET: {Math.min(99, score + 24)}%
                </AppText>
              </View>
            </View>
            <ProgressBar progress={score / 100} height={10} />
            <AppText variant="supporting" tone="secondary">
              Self-reported baseline. Watch this climb as you move through
              your stages.
            </AppText>
          </Surface>

          <Surface tone="stone" style={styles.focusCard}>
            <AppText variant="label" tone="secondary">
              FIRST PRIORITY PILLAR
            </AppText>
            <AppText variant="cardHeading">{pillarLabel}</AppText>
            <AppText variant="body" tone="secondary">
              {summary}
            </AppText>
          </Surface>
        </View>

        <View style={styles.footer}>
          <Button
            label="Go to my path"
            onPress={() => router.replace('/(main)/home')}
          />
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
    gap: spacing.xl,
  },
  header: {
    alignItems: 'flex-start',
  },
  content: {
    gap: spacing.lg,
  },
  noodleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.base,
  },
  noodleCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  scoreCard: {
    gap: spacing.md,
  },
  scoreTop: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  targetPill: {
    backgroundColor: colors.brand.mustard,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
  },
  focusCard: {
    gap: spacing.xs,
  },
  footer: {
    paddingTop: spacing.sm,
  },
});
