import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Crown, User as UserIcon } from 'lucide-react-native';

import { AppText } from '@/components';
import { NoodleBadge } from '@/illustrations';
import { colors, radius, spacing } from '@/theme';

interface ProfileHeaderProps {
  displayName: string;
  isPro: boolean;
  chapterLabel: string;
  onOpenAccount: () => void;
}

export function ProfileHeader({
  displayName,
  isPro,
  chapterLabel,
  onOpenAccount,
}: ProfileHeaderProps) {
  return (
    <View style={styles.wrapper}>
      <View style={styles.titleRow}>
        <AppText variant="pageHeading" style={styles.pageTitle}>
          Your progress
        </AppText>
        <Pressable
          onPress={onOpenAccount}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Account and profile settings"
          style={({ pressed }) => [styles.accountBtn, pressed && styles.pressed]}
        >
          <UserIcon size={17} color={colors.brand.ink} strokeWidth={2.2} />
          <AppText variant="caption" tone="primary">
            Account
          </AppText>
        </Pressable>
      </View>

      <View style={styles.profileRow}>
        <NoodleBadge size={62} />
        <View style={styles.infoCol}>
          <View style={styles.nameRow}>
            <AppText
              variant="cardHeading"
              numberOfLines={1}
              ellipsizeMode="tail"
              style={styles.displayName}
            >
              {displayName}
            </AppText>
            {isPro ? (
              <View style={styles.proBadge}>
                <Crown size={11} color={colors.text.inverse} strokeWidth={2.3} />
                <AppText variant="label" tone="inverse" style={styles.proBadgeText}>
                  PRO
                </AppText>
              </View>
            ) : null}
          </View>
          <AppText variant="supporting" tone="secondary" numberOfLines={1}>
            {chapterLabel}
          </AppText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.base,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  pageTitle: {
    flexShrink: 1,
  },
  accountBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.background.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    flexShrink: 0,
  },
  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.97 }],
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.background.surface,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.lg,
    padding: spacing.base,
  },
  infoCol: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  displayName: {
    flexShrink: 1,
    fontWeight: '700',
  },
  proBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.brand.cobalt,
    borderRadius: radius.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
    flexShrink: 0,
  },
  proBadgeText: {
    fontSize: 10,
    lineHeight: 13,
  },
});
