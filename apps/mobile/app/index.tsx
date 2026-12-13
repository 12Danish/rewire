import React, { useState } from 'react';
import { Redirect, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AppText,
  Button,
  ProgressBar,
  Surface,
  Wordmark,
} from '@/components';
import { BauhausHero, NoodleBadge } from '@/illustrations';
import { useAuthStore } from '@/store/authStore';
import { colors, layout, radius, spacing } from '@/theme';

export default function IntroScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const [beat, setBeat] = useState<0 | 1 | 2>(0);

  if (user) {
    return (
      <Redirect
        href={
          user.has_completed_diagnostic
            ? '/(main)/home'
            : '/(onboarding)/diagnostic'
        }
      />
    );
  }

  const goToEmail = () => {
    router.push('/(auth)/email');
  };

  if (beat === 0) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.storyContainer}>
          <View style={styles.topRow}>
            <ProgressBar progress={0.33} height={6} style={styles.topProgress} />
            <Pressable
              onPress={() => setBeat(2)}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Skip intro"
            >
              <AppText variant="caption" tone="muted">
                Skip
              </AppText>
            </Pressable>
          </View>

          <View style={styles.storyBody}>
            <View style={styles.dotRow}>
              <View style={[styles.dot, { backgroundColor: colors.brand.cobalt }]} />
              <View style={[styles.dot, { backgroundColor: colors.brand.mustard }]} />
              <View style={[styles.dot, { backgroundColor: colors.brand.vermilion }]} />
            </View>
            <AppText variant="heroHeading">
              Use AI to do all your thinking?
            </AppText>
            <AppText variant="sectionHeading" tone="secondary">
              You’re not alone.
            </AppText>
            <AppText variant="body" tone="muted" style={styles.storyCopy}>
              Every prompt you outsource saves a minute—and quietly lets your
              own reasoning muscles go to sleep.
            </AppText>
          </View>

          <Button label="Continue" onPress={() => setBeat(1)} />
        </View>
      </SafeAreaView>
    );
  }

  if (beat === 1) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.storyContainer}>
          <View style={styles.topRow}>
            <ProgressBar progress={0.66} height={6} style={styles.topProgress} />
            <Pressable
              onPress={() => setBeat(2)}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Skip intro"
            >
              <AppText variant="caption" tone="muted">
                Skip
              </AppText>
            </Pressable>
          </View>

          <View style={styles.storyBody}>
            <NoodleBadge size={96} />
            <AppText variant="heroHeading">
              Power up those brain cells.
            </AppText>
            <AppText variant="body" tone="secondary" style={styles.storyCopy}>
              Short, calm daily challenges designed to sharpen focus, structured
              logic, and original synthesis—without the fluff.
            </AppText>

            <View style={styles.pillarsRow}>
              <Surface tone="surface" style={styles.pillarPill}>
                <View style={[styles.pillarSwatch, { backgroundColor: colors.brand.cobalt }]} />
                <AppText variant="caption">Focus</AppText>
              </Surface>
              <Surface tone="surface" style={styles.pillarPill}>
                <View style={[styles.pillarSwatch, { backgroundColor: colors.brand.mustard }]} />
                <AppText variant="caption">Logic</AppText>
              </Surface>
              <Surface tone="surface" style={styles.pillarPill}>
                <View style={[styles.pillarSwatch, { backgroundColor: colors.brand.vermilion }]} />
                <AppText variant="caption">Synthesis</AppText>
              </Surface>
            </View>
          </View>

          <Button label="Meet rewire." onPress={() => setBeat(2)} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.heroContainer}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Wordmark size="hero" />
        </View>

        <View style={styles.heroArt}>
          <BauhausHero width={300} height={262} />
        </View>

        <View style={styles.copyBlock}>
          <AppText variant="sectionHeading">The art of thinking.</AppText>
          <AppText variant="body" tone="secondary" style={styles.subtitle}>
            In a world full of artificial intelligence, rediscover your own.
          </AppText>
        </View>

        <View style={styles.ctaBlock}>
          <Button label="Rewire your mind" onPress={goToEmail} />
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
  storyContainer: {
    flex: 1,
    paddingHorizontal: layout.screenPaddingX,
    paddingTop: spacing.base,
    paddingBottom: spacing['2xl'],
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.base,
  },
  topProgress: {
    flex: 1,
  },
  storyBody: {
    gap: spacing.base,
    marginVertical: spacing.xl,
  },
  dotRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: radius.full,
  },
  storyCopy: {
    maxWidth: 330,
  },
  pillarsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  pillarPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
  },
  pillarSwatch: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
  },
  heroContainer: {
    flexGrow: 1,
    paddingHorizontal: layout.screenPaddingX,
    paddingTop: spacing.xl,
    paddingBottom: spacing['2xl'],
    justifyContent: 'space-between',
    gap: spacing.xl,
  },
  header: {
    alignItems: 'flex-start',
  },
  heroArt: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyBlock: {
    gap: spacing.sm,
  },
  subtitle: {
    maxWidth: 320,
  },
  ctaBlock: {
    paddingTop: spacing.sm,
  },
});
