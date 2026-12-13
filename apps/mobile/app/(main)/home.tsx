import React from 'react';
import { Redirect, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Button, Surface, Wordmark } from '@/components';
import { NoodleBadge } from '@/illustrations';
import { useAuthStore } from '@/store/authStore';
import { colors, layout, spacing } from '@/theme';

export default function MainHomePlaceholder() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  if (!user) {
    return <Redirect href="/" />;
  }

  const handleLogout = async () => {
    await logout();
    router.replace('/');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <Wordmark size="standard" />
          <AppText variant="caption" tone="cobalt">
            {user.is_lifetime_pro ? 'Lifetime Pro' : 'Free Plan'}
          </AppText>
        </View>

        <View style={styles.body}>
          <NoodleBadge size={84} />
          <AppText variant="label" tone="success">
            VERIFIED SESSION ACTIVE
          </AppText>
          <AppText variant="pageHeading">You’re in, thinker.</AppText>
          <AppText variant="body" tone="secondary">
            Signed in as {user.email}. Next time you open rewire., you’ll skip
            the magic code completely.
          </AppText>

          <Surface tone="surface" style={styles.statsCard}>
            <View style={styles.statItem}>
              <AppText variant="stat">{user.clarity_points}</AppText>
              <AppText variant="caption" tone="muted">
                Clarity Points
              </AppText>
            </View>
            <View style={styles.divider} />
            <View style={styles.statItem}>
              <AppText variant="stat">{user.streak_days}</AppText>
              <AppText variant="caption" tone="muted">
                Day Streak
              </AppText>
            </View>
          </Surface>

          <Surface tone="stone">
            <AppText variant="cardHeading">Up next: Phase 3</AppText>
            <AppText variant="supporting" tone="secondary" style={styles.nextCopy}>
              4-question cognitive diagnostic + Duolingo-style Bauhaus stage
              timeline.
            </AppText>
          </Surface>
        </View>

        <Button label="Sign out" variant="secondary" onPress={handleLogout} />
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
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  body: {
    gap: spacing.base,
  },
  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    marginTop: spacing.xs,
  },
  statItem: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  divider: {
    width: 1,
    height: 44,
    backgroundColor: colors.border.default,
  },
  nextCopy: {
    marginTop: spacing.xs,
  },
});
