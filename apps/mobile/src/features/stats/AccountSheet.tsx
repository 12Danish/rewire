import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Crown, LogOut, RotateCcw, X } from 'lucide-react-native';

import { AppText, Button, Input, Surface } from '@/components';
import { NoodleBadge } from '@/illustrations';
import { colors, radius, spacing, useResponsiveLayout } from '@/theme';

interface AccountSheetProps {
  visible: boolean;
  displayName: string;
  email: string;
  memberSince: string;
  isPro: boolean;
  onClose: () => void;
  onSaveDisplayName: (name: string) => Promise<void>;
  onUpgradePro: () => void;
  onLogout: () => void;
  onDevReplayAwakening?: () => void;
}

export function AccountSheet({
  visible,
  displayName,
  email,
  memberSince,
  isPro,
  onClose,
  onSaveDisplayName,
  onUpgradePro,
  onLogout,
  onDevReplayAwakening,
}: AccountSheetProps) {
  const { screenPaddingX, sheetContainerStyle } = useResponsiveLayout();
  const [nameInput, setNameInput] = useState(displayName);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setNameInput(displayName);
      setSaveMessage(null);
      setSaveError(null);
    }
  }, [visible, displayName]);

  if (!visible) return null;

  const handleSaveName = async () => {
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setSaveError('Display name cannot be blank.');
      return;
    }
    setSaving(true);
    setSaveError(null);
    setSaveMessage(null);
    try {
      await onSaveDisplayName(trimmed);
      setSaveMessage('Display name updated.');
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Failed to update display name.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.modalRoot}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Pressable style={styles.backdrop} onPress={onClose} />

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
              <AppText variant="sectionHeading">Account</AppText>
              <Pressable
                onPress={onClose}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Close account"
                style={styles.closeBtn}
              >
                <X size={18} color={colors.text.secondary} strokeWidth={2.2} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.scrollContent}
            >
              <Surface tone="cream" style={styles.identityCard}>
                <NoodleBadge size={54} />
                <View style={styles.identityInfo}>
                  <View style={styles.planRow}>
                    <View style={[styles.planBadge, isPro && styles.planBadgePro]}>
                      <Crown
                        size={11}
                        color={isPro ? colors.text.inverse : colors.brand.ink}
                        strokeWidth={2.3}
                      />
                      <AppText
                        variant="label"
                        tone={isPro ? 'inverse' : 'primary'}
                        style={styles.planText}
                      >
                        {isPro ? 'LIFETIME PRO' : 'FREE PLAN'}
                      </AppText>
                    </View>
                  </View>
                  <AppText variant="supporting" tone="primary" numberOfLines={1}>
                    {email}
                  </AppText>
                  <AppText variant="caption" tone="muted">
                    Member since {memberSince}
                  </AppText>
                </View>
              </Surface>

              <View style={styles.formBlock}>
                <Input
                  label="Display name"
                  value={nameInput}
                  onChangeText={(txt) => {
                    setNameInput(txt);
                    if (saveMessage) setSaveMessage(null);
                    if (saveError) setSaveError(null);
                  }}
                  maxLength={80}
                  returnKeyType="done"
                  onSubmitEditing={() => void handleSaveName()}
                  error={saveError ?? undefined}
                />
                {saveMessage ? (
                  <AppText variant="caption" tone="success">
                    {saveMessage}
                  </AppText>
                ) : null}
                <Button
                  label="Save profile"
                  variant="secondary"
                  onPress={() => void handleSaveName()}
                  loading={saving}
                  disabled={nameInput.trim() === displayName}
                />
              </View>

              {!isPro ? (
                <Button
                  label="Unlock Lifetime Pro ($29)"
                  onPress={onUpgradePro}
                />
              ) : null}

              <Pressable
                onPress={onLogout}
                accessibilityRole="button"
                accessibilityLabel="Sign out"
                style={({ pressed }) => [styles.signOutBtn, pressed && styles.pressed]}
              >
                <LogOut size={16} color={colors.feedback.error} strokeWidth={2.2} />
                <AppText variant="button" tone="error">
                  Sign out
                </AppText>
              </Pressable>
              <AppText variant="caption" tone="muted" style={styles.signOutHint}>
                Signs out and replays the Awakening intro the next time you open rewire.
              </AppText>

              {__DEV__ && onDevReplayAwakening ? (
                <Surface tone="stone" style={styles.devBox}>
                  <AppText variant="label" tone="secondary">
                    DEVELOPER TOOLS (DEV ONLY)
                  </AppText>
                  <Pressable
                    onPress={onDevReplayAwakening}
                    style={({ pressed }) => [styles.devAction, pressed && styles.pressed]}
                  >
                    <RotateCcw size={15} color={colors.brand.ink} strokeWidth={2.2} />
                    <AppText variant="caption" tone="primary">
                      Replay Awakening & reset local onboarding
                    </AppText>
                  </Pressable>
                </Surface>
              ) : null}
            </ScrollView>
          </SafeAreaView>
        </View>
      </KeyboardAvoidingView>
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  scrollContent: {
    gap: spacing.base,
    paddingBottom: spacing.sm,
  },
  identityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  identityInfo: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  planRow: {
    flexDirection: 'row',
    marginBottom: 2,
  },
  planBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.brand.mustard,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  planBadgePro: {
    backgroundColor: colors.brand.cobalt,
  },
  planText: {
    fontSize: 10,
    lineHeight: 13,
  },
  formBlock: {
    gap: spacing.sm,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.default,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.background.primary,
  },
  signOutHint: {
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.78,
  },
  devBox: {
    gap: spacing.sm,
  },
  devAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
