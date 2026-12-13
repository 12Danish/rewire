import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AppText,
  Button,
  ProgressBar,
  Surface,
  Wordmark,
} from '@/components';
import { BauhausHero, NoodleBadge } from '@/illustrations';
import { colors, layout, spacing } from '@/theme';

export default function FoundationScreen() {
  const [tapped, setTapped] = useState(false);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Editorial Hero Wordmark */}
        <View style={styles.header}>
          <Wordmark size="hero" />
        </View>

        {/* Bauhaus Geometric Hero */}
        <View style={styles.heroArt}>
          <BauhausHero width={300} height={262} />
        </View>

        {/* Brand Messaging */}
        <View style={styles.copyBlock}>
          <AppText variant="sectionHeading">The art of thinking.</AppText>
          <AppText variant="body" tone="secondary" style={styles.subtitle}>
            In a world full of artificial intelligence, rediscover your own.
          </AppText>
        </View>

        {/* Noodle Coach Preview */}
        <Surface tone="surface" style={styles.noodleCard}>
          <NoodleBadge size={72} />
          <View style={styles.noodleText}>
            <AppText variant="label" tone="cobalt">
              MEET NOODLE
            </AppText>
            <AppText variant="cardHeading" style={styles.noodleHeading}>
              Ready to warm up those neurons?
            </AppText>
            <AppText variant="supporting" tone="secondary">
              Phase 1 design system & foundation live.
            </AppText>
            <ProgressBar progress={tapped ? 1 : 0.33} style={styles.progress} />
          </View>
        </Surface>

        {/* Primary CTA */}
        <View style={styles.ctaBlock}>
          <Button
            label={tapped ? 'Foundation verified — ready for Phase 2' : 'Rewire your mind'}
            onPress={() => setTapped((prev) => !prev)}
          />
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
    marginVertical: spacing.sm,
  },
  copyBlock: {
    gap: spacing.sm,
  },
  subtitle: {
    maxWidth: 320,
  },
  noodleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.base,
  },
  noodleText: {
    flex: 1,
    gap: spacing.xs,
  },
  noodleHeading: {
    marginTop: 2,
  },
  progress: {
    marginTop: spacing.sm,
  },
  ctaBlock: {
    paddingTop: spacing.sm,
  },
});
