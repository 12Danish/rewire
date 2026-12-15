import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Compass,
  Crown,
  Flame,
  Layers,
  Radar,
  Shield,
  Sparkles,
  Star,
  X,
  Zap,
} from 'lucide-react-native';

import { AchievementItem } from '@/api/client';
import { AppText, Button, ProgressBar, Surface } from '@/components';
import { colors, radius, spacing, useResponsiveLayout } from '@/theme';

export function AchievementBadgeIcon({
  iconKey,
  unlocked,
  size = 20,
}: {
  iconKey: string;
  unlocked: boolean;
  size?: number;
}) {
  const color = unlocked ? colors.brand.cobalt : colors.text.muted;
  const sw = 2.2;
  switch (iconKey) {
    case 'sparkles':
      return <Sparkles size={size} color={color} strokeWidth={sw} />;
    case 'compass':
      return <Compass size={size} color={color} strokeWidth={sw} />;
    case 'star':
      return (
        <Star
          size={size}
          color={unlocked ? '#B88414' : color}
          fill={unlocked ? colors.brand.mustard : 'transparent'}
          strokeWidth={sw}
        />
      );
    case 'flame':
      return (
        <Flame
          size={size}
          color={unlocked ? colors.brand.vermilion : color}
          strokeWidth={sw}
        />
      );
    case 'layers':
      return <Layers size={size} color={color} strokeWidth={sw} />;
    case 'radar':
      return <Radar size={size} color={color} strokeWidth={sw} />;
    case 'zap':
      return <Zap size={size} color={color} strokeWidth={sw} />;
    case 'shield':
      return <Shield size={size} color={color} strokeWidth={sw} />;
    case 'crown':
      return (
        <Crown
          size={size}
          color={unlocked ? '#B88414' : color}
          strokeWidth={sw}
        />
      );
    default:
      return <Sparkles size={size} color={color} strokeWidth={sw} />;
  }
}

interface AchievementsSectionProps {
  achievements: AchievementItem[];
}

export function AchievementsSection({ achievements }: AchievementsSectionProps) {
  const { height, screenPaddingX, sheetContainerStyle } = useResponsiveLayout();
  const [modalVisible, setModalVisible] = useState(false);

  const previewItems = useMemo(() => {
    const unlocked = achievements
      .filter((a) => a.unlocked)
      .sort((a, b) =>
        (b.unlocked_at ?? '').localeCompare(a.unlocked_at ?? '')
      );
    const closestLocked = achievements
      .filter((a) => !a.unlocked)
      .sort(
        (a, b) =>
          b.progress_value / Math.max(1, b.threshold) -
          a.progress_value / Math.max(1, a.threshold)
      );

    return [...unlocked.slice(0, 2), ...closestLocked].slice(0, 3);
  }, [achievements]);

  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  return (
    <>
      <Surface tone="surface" style={styles.card}>
        <View style={styles.headerRow}>
          <View style={styles.titleCol}>
            <AppText variant="cardHeading">Achievements</AppText>
            <AppText variant="caption" tone="muted">
              {unlockedCount} of {achievements.length} unlocked
            </AppText>
          </View>
          <Pressable
            onPress={() => setModalVisible(true)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="View all achievements"
            style={({ pressed }) => [styles.viewAllBtn, pressed && styles.pressed]}
          >
            <AppText variant="caption" tone="cobalt">
              View all
            </AppText>
          </Pressable>
        </View>

        <View style={styles.previewRow}>
          {previewItems.map((item) => {
            const pct = Math.min(1, item.progress_value / Math.max(1, item.threshold));
            return (
              <Pressable
                key={item.id}
                onPress={() => setModalVisible(true)}
                style={[
                  styles.previewTile,
                  !item.unlocked && styles.previewTileLocked,
                ]}
              >
                <View
                  style={[
                    styles.iconCircle,
                    item.unlocked
                      ? styles.iconCircleUnlocked
                      : styles.iconCircleLocked,
                  ]}
                >
                  <AchievementBadgeIcon
                    iconKey={item.icon_key}
                    unlocked={item.unlocked}
                    size={22}
                  />
                </View>
                <AppText
                  variant="caption"
                  tone={item.unlocked ? 'primary' : 'muted'}
                  numberOfLines={2}
                  style={styles.tileName}
                >
                  {item.name}
                </AppText>
                <ProgressBar progress={item.unlocked ? 1 : pct} height={4} />
              </Pressable>
            );
          })}
        </View>
      </Surface>

      {/* Full 9-Achievement Collection Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalRoot}>
          <Pressable
            style={styles.backdrop}
            onPress={() => setModalVisible(false)}
          />
          <View
            style={[
              styles.sheet,
              sheetContainerStyle,
              { paddingHorizontal: screenPaddingX },
            ]}
          >
            <SafeAreaView edges={['bottom']} style={styles.safeInner}>
              <View style={styles.handle} />
              <View style={styles.modalHeader}>
                <View style={styles.titleCol}>
                  <AppText variant="label" tone="cobalt">
                    MILESTONES
                  </AppText>
                  <AppText variant="sectionHeading">
                    All achievements ({unlockedCount}/{achievements.length})
                  </AppText>
                </View>
                <Pressable
                  onPress={() => setModalVisible(false)}
                  hitSlop={10}
                  style={styles.closeBtn}
                >
                  <X size={18} color={colors.text.secondary} strokeWidth={2.2} />
                </Pressable>
              </View>

              <ScrollView
                style={{ maxHeight: Math.min(480, Math.round(height * 0.54)) }}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
              >
                {achievements.map((item) => {
                  const progressRatio = Math.min(
                    1,
                    item.progress_value / Math.max(1, item.threshold)
                  );
                  const dateText = item.unlocked_at
                    ? new Date(item.unlocked_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })
                    : null;

                  return (
                    <View
                      key={item.id}
                      style={[
                        styles.fullRow,
                        !item.unlocked && styles.fullRowLocked,
                      ]}
                    >
                      <View
                        style={[
                          styles.fullIconCircle,
                          item.unlocked
                            ? styles.iconCircleUnlocked
                            : styles.iconCircleLocked,
                        ]}
                      >
                        <AchievementBadgeIcon
                          iconKey={item.icon_key}
                          unlocked={item.unlocked}
                          size={22}
                        />
                      </View>
                      <View style={styles.fullInfoCol}>
                        <View style={styles.fullTopLine}>
                          <AppText
                            variant="button"
                            tone={item.unlocked ? 'primary' : 'secondary'}
                            style={styles.flex}
                          >
                            {item.name}
                          </AppText>
                          {item.unlocked ? (
                            <View style={styles.unlockedPill}>
                              <AppText variant="label" tone="cobalt">
                                {dateText ? `Unlocked ${dateText}` : 'Unlocked'}
                              </AppText>
                            </View>
                          ) : (
                            <AppText
                              variant="caption"
                              tone="muted"
                              style={styles.tabular}
                            >
                              {Math.min(item.progress_value, item.threshold)}/
                              {item.threshold}
                            </AppText>
                          )}
                        </View>
                        <AppText variant="caption" tone="secondary">
                          {item.description}
                        </AppText>
                        <ProgressBar
                          progress={item.unlocked ? 1 : progressRatio}
                          height={5}
                        />
                      </View>
                    </View>
                  );
                })}
              </ScrollView>

              <Button
                label="Done"
                variant="secondary"
                onPress={() => setModalVisible(false)}
              />
            </SafeAreaView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  titleCol: {
    flex: 1,
    gap: 2,
  },
  viewAllBtn: {
    backgroundColor: colors.interactive.primarySubtle,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  pressed: {
    opacity: 0.78,
  },
  previewRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  previewTile: {
    flex: 1,
    backgroundColor: colors.background.primary,
    borderRadius: radius.md,
    padding: spacing.sm,
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  previewTileLocked: {
    opacity: 0.78,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleUnlocked: {
    backgroundColor: colors.interactive.primarySubtle,
  },
  iconCircleLocked: {
    backgroundColor: colors.brand.stone,
  },
  tileName: {
    textAlign: 'center',
    fontSize: 12,
    lineHeight: 15,
    fontWeight: '600',
    minHeight: 30,
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(23, 23, 23, 0.36)',
  },
  sheet: {
    backgroundColor: colors.background.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: spacing.sm,
    maxHeight: '88%',
  },
  safeInner: {
    paddingBottom: spacing.lg,
    gap: spacing.base,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.border.default,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.background.primary,
    borderWidth: 1,
    borderColor: colors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollList: {
    maxHeight: 440,
  },
  scrollContent: {
    gap: spacing.md,
    paddingBottom: spacing.sm,
  },
  fullRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.background.primary,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  fullRowLocked: {
    opacity: 0.72,
  },
  fullIconCircle: {
    width: 46,
    height: 46,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  fullInfoCol: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  fullTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
  },
  unlockedPill: {
    backgroundColor: colors.interactive.primarySubtle,
    borderRadius: radius.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
});
