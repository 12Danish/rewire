import React, { useState } from 'react';
import { Redirect, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DiagnosticSubmitPayload } from '@/api/client';
import { AppText, Button, ProgressBar, Wordmark } from '@/components';
import { useAuthStore } from '@/store/authStore';
import { useProgressStore } from '@/store/progressStore';
import { colors, radius, spacing, useResponsiveLayout } from '@/theme';

interface OptionItem {
  value: string;
  label: string;
  sublabel?: string;
}

interface QuestionSpec {
  key: keyof DiagnosticSubmitPayload;
  tag: string;
  prompt: string;
  options: OptionItem[];
}

const QUESTIONS: QuestionSpec[] = [
  {
    key: 'ai_frequency',
    tag: 'QUESTION 1 OF 4',
    prompt: 'How often do you ask AI before thinking it through yourself?',
    options: [
      { value: 'daily_heavy', label: 'Almost everything', sublabel: 'Emails, outlines, decisions: AI is my default' },
      { value: 'several_times', label: 'Several times a day', sublabel: 'Whenever I hit mild friction' },
      { value: 'occasional', label: 'A few times a week', sublabel: 'Mostly for brainstorming or edits' },
      { value: 'rarely', label: 'Rarely', sublabel: 'I usually draft solo first' },
    ],
  },
  {
    key: 'blank_page_friction',
    tag: 'QUESTION 2 OF 4',
    prompt: 'When you face a blank page, what happens first?',
    options: [
      { value: 'always_prompt', label: 'Instant prompt', sublabel: 'I let AI write the first draft' },
      { value: 'usually_prompt', label: 'Ask for an outline', sublabel: 'I struggle to structure thoughts solo' },
      { value: 'draft_first', label: 'Rough notes first', sublabel: 'Then I hand it to AI to polish' },
      { value: 'independent', label: 'I write it myself', sublabel: 'I just want to stay sharp' },
    ],
  },
  {
    key: 'rustiest_skill',
    tag: 'QUESTION 3 OF 4',
    prompt: 'Which thinking muscle feels rustiest right now?',
    options: [
      { value: 'focus', label: 'Spotting weak reasoning', sublabel: 'Catching plausible-sounding fluff & bias' },
      { value: 'logic', label: 'Step-by-step deduction', sublabel: 'Working through constraints without hints' },
      { value: 'synthesis', label: 'Original synthesis', sublabel: 'Forming my own first-principles take' },
    ],
  },
  {
    key: 'daily_goal',
    tag: 'QUESTION 4 OF 4',
    prompt: 'How many minutes a day can you train your own mind?',
    options: [
      { value: '5_min', label: '5 minutes / day', sublabel: 'Quick daily mental warm-up' },
      { value: '10_min', label: '10 minutes / day', sublabel: 'Recommended for steady rewiring' },
      { value: '15_min', label: '15 minutes / day', sublabel: 'Deep independent thinking habit' },
    ],
  },
];

export default function DiagnosticScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const submitDiagnostic = useProgressStore((s) => s.submitDiagnostic);
  const loading = useProgressStore((s) => s.loading);
  const error = useProgressStore((s) => s.error);

  const { screenPaddingX, formColumnStyle } = useResponsiveLayout();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Partial<DiagnosticSubmitPayload>>({});

  if (!user) {
    return <Redirect href="/" />;
  }

  const current = QUESTIONS[step];
  const selectedValue = answers[current.key];
  const isLast = step === QUESTIONS.length - 1;

  const handleSelect = (value: string) => {
    setAnswers((prev) => ({
      ...prev,
      [current.key]: value,
    }));
  };

  const handleNext = async () => {
    if (!selectedValue) return;

    if (!isLast) {
      setStep((s) => s + 1);
      return;
    }

    try {
      await submitDiagnostic({
        ai_frequency: answers.ai_frequency ?? 'several_times',
        blank_page_friction: answers.blank_page_friction ?? 'usually_prompt',
        rustiest_skill: (answers.rustiest_skill as 'focus' | 'logic' | 'synthesis') ?? 'focus',
        daily_goal: answers.daily_goal ?? '10_min',
      });
      router.replace('/(onboarding)/baseline');
    } catch {
      // error stored in progressStore
    }
  };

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
          <View style={styles.topSection}>
          <View style={styles.headerRow}>
            {step > 0 ? (
              <Pressable
                onPress={() => setStep((s) => Math.max(0, s - 1))}
                hitSlop={12}
              >
                <AppText variant="caption" tone="secondary">
                  ← Back
                </AppText>
              </Pressable>
            ) : (
              <Wordmark size="standard" />
            )}
            <AppText variant="caption" tone="muted">
              {step + 1} / {QUESTIONS.length}
            </AppText>
          </View>
          <ProgressBar progress={(step + 1) / QUESTIONS.length} height={6} />
        </View>

        <View style={styles.questionBlock}>
          <AppText variant="label" tone="cobalt">
            {current.tag}
          </AppText>
          <AppText variant="pageHeading">{current.prompt}</AppText>

          <View style={styles.optionsList}>
            {current.options.map((opt) => {
              const isSelected = selectedValue === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => handleSelect(opt.value)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected }}
                  style={[
                    styles.optionCard,
                    isSelected && styles.optionCardSelected,
                  ]}
                >
                  <View style={styles.optionHeader}>
                    <AppText
                      variant="cardHeading"
                      tone={isSelected ? 'cobalt' : 'primary'}
                      style={styles.optionTitle}
                    >
                      {opt.label}
                    </AppText>
                    <View
                      style={[
                        styles.radioOuter,
                        isSelected && styles.radioOuterSelected,
                      ]}
                    >
                      {isSelected ? <View style={styles.radioInner} /> : null}
                    </View>
                  </View>
                  {opt.sublabel ? (
                    <AppText variant="supporting" tone="secondary">
                      {opt.sublabel}
                    </AppText>
                  ) : null}
                </Pressable>
              );
            })}
          </View>

          {error ? (
            <AppText variant="caption" tone="error">
              {error}
            </AppText>
          ) : null}
        </View>

        <View style={styles.footer}>
          <Button
            label={isLast ? 'See my starting point' : 'Continue'}
            onPress={handleNext}
            disabled={!selectedValue}
            loading={loading}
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
  topSection: {
    gap: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  questionBlock: {
    gap: spacing.base,
  },
  optionsList: {
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  optionCard: {
    backgroundColor: colors.background.surface,
    borderWidth: 1.5,
    borderColor: colors.border.default,
    borderRadius: radius.lg,
    padding: spacing.base,
    gap: spacing.xs,
  },
  optionCardSelected: {
    backgroundColor: colors.interactive.primarySubtle,
    borderColor: colors.border.active,
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  optionTitle: {
    flex: 1,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: radius.full,
    borderWidth: 2,
    borderColor: colors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterSelected: {
    borderColor: colors.brand.cobalt,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: radius.full,
    backgroundColor: colors.brand.cobalt,
  },
  footer: {
    paddingTop: spacing.sm,
  },
});
