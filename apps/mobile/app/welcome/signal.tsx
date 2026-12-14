import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Button, Surface, Wordmark } from '@/components';
import { AnimatedNoodle } from '@/features/awakening/components/AnimatedNoodle';
import { useOnboardingStore } from '@/store/onboardingStore';
import { colors, layout, spacing } from '@/theme';

/**
 * Milestone 1 verified landing route for The Awakening.
 * Phase 6 (Milestone 2) replaces this stub with the playable 7-round Signal Stroop game.
 */
export default function SignalWelcomeStubScreen() {
  const router = useRouter();
  const introCompleted = useOnboardingStore((s) => s.introCompleted);
  const resetForDev = useOnboardingStore((s) => s.resetForDev);

  const handleReplay = async () => {
    await resetForDev();
    router.replace('/');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
          <Wordmark size="standard" />
          <AppText variant="label" tone="cobalt">
            STAGE 1 · SIGNAL
          </AppText>
        </View>

        <View style={styles.center}>
          <AnimatedNoodle size={168} pose="idle" />
          <AppText variant="pageHeading" style={styles.title}>
            Awakening complete.
          </AppText>
          <AppText variant="body" tone="secondary" style={styles.subtitle}>
            Your first-launch flag is saved (
            {introCompleted ? 'rewire:intro_completed:v1 = true' : 'pending'}
            ). Milestone 2 drops the playable Signal Stroop game right here.
          </AppText>

          <Surface tone="stone" style={styles.infoCard}>
            <AppText variant="label" tone="secondary">
              READY TO SIGN IN OR CONTINUE
            </AppText>
            <AppText variant="supporting" tone="secondary">
              You can jump straight into your existing account now, or replay
              The Awakening to inspect motion and audio cues.
            </AppText>
          </Surface>
        </View>

        <View style={styles.footer}>
          <Button
            label="Continue to Sign In →"
            onPress={() => router.push('/(auth)/email')}
          />
          {__DEV__ ? (
            <Button
              label="Replay Awakening (Dev)"
              variant="secondary"
              onPress={() => void handleReplay()}
            />
          ) : null}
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
    paddingTop: spacing.base,
    paddingBottom: spacing['2xl'],
    justifyContent: 'space-between',
    gap: spacing.xl,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  center: {
    alignItems: 'center',
    gap: spacing.base,
  },
  title: {
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
    maxWidth: 330,
  },
  infoCard: {
    width: '100%',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  footer: {
    gap: spacing.sm,
  },
});
