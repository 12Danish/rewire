import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Flame, Trophy, X } from 'lucide-react-native';

import { AppText, Button } from '@/components';
import { colors, radius, spacing, useResponsiveLayout } from '@/theme';

const WEEKDAY_HEADERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function buildMonthGrid(checkinDates: string[]) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const todayIso = `${year}-${String(month + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const checkinSet = new Set(checkinDates);

  const monthLabel = now.toLocaleString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: Array<{
    key: string;
    day: number | null;
    checkedIn: boolean;
    isToday: boolean;
  }> = [];

  for (let i = 0; i < startOffset; i++) {
    cells.push({ key: `pad-${i}`, day: null, checkedIn: false, isToday: false });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(
      d
    ).padStart(2, '0')}`;
    cells.push({
      key: iso,
      day: d,
      checkedIn: checkinSet.has(iso),
      isToday: iso === todayIso,
    });
  }

  return { monthLabel, cells };
}

interface MonthlyCalendarSheetProps {
  visible: boolean;
  checkinDates: string[];
  currentStreak: number;
  longestStreak: number;
  onClose: () => void;
}

export function MonthlyCalendarSheet({
  visible,
  checkinDates,
  currentStreak,
  longestStreak,
  onClose,
}: MonthlyCalendarSheetProps) {
  const { screenPaddingX, sheetContainerStyle } = useResponsiveLayout();
  if (!visible) return null;

  const { monthLabel, cells } = buildMonthGrid(checkinDates);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.modalRoot}>
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityLabel="Close calendar"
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

            <View style={styles.headerRow}>
              <View style={styles.titleCol}>
                <AppText variant="label" tone="cobalt">
                  STREAK HISTORY
                </AppText>
                <AppText variant="sectionHeading">{monthLabel}</AppText>
              </View>
              <Pressable
                onPress={onClose}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Close calendar"
                style={styles.closeBtn}
              >
                <X size={18} color={colors.text.secondary} strokeWidth={2.2} />
              </Pressable>
            </View>

            <View style={styles.summaryRow}>
              <View style={styles.summaryPill}>
                <Flame size={15} color={colors.brand.vermilion} strokeWidth={2.3} />
                <AppText variant="caption">
                  Current: {currentStreak} {currentStreak === 1 ? 'day' : 'days'}
                </AppText>
              </View>
              <View style={styles.summaryPill}>
                <Trophy size={15} color="#B88414" strokeWidth={2.2} />
                <AppText variant="caption">
                  Best: {longestStreak} {longestStreak === 1 ? 'day' : 'days'}
                </AppText>
              </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.calendarGrid}>
                {WEEKDAY_HEADERS.map((hdr, idx) => (
                  <View key={`hdr-${idx}`} style={styles.cell}>
                    <AppText variant="label" tone="muted">
                      {hdr}
                    </AppText>
                  </View>
                ))}

                {cells.map((cell) => (
                  <View key={cell.key} style={styles.cell}>
                    {cell.day !== null ? (
                      <View
                        style={[
                          styles.dayCircle,
                          cell.checkedIn && styles.dayChecked,
                          cell.isToday && !cell.checkedIn && styles.dayToday,
                        ]}
                      >
                        <AppText
                          variant="caption"
                          tone={cell.checkedIn ? 'inverse' : 'primary'}
                        >
                          {cell.day}
                        </AppText>
                      </View>
                    ) : null}
                  </View>
                ))}
              </View>
            </ScrollView>

            <Button label="Done" variant="secondary" onPress={onClose} />
          </SafeAreaView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
    maxHeight: '85%',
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
  summaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  summaryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.background.primary,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingVertical: spacing.xs,
  },
  cell: {
    width: '14.285%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircle: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayChecked: {
    backgroundColor: colors.brand.cobalt,
  },
  dayToday: {
    borderWidth: 2,
    borderColor: colors.brand.mustard,
    backgroundColor: colors.background.primary,
  },
});
