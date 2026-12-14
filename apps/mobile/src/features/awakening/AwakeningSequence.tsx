import { useRouter } from 'expo-router';
import React, { useCallback, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { AwakeningControls } from '@/features/awakening/components/AwakeningControls';
import { useAwakeningTimeline } from '@/features/awakening/hooks/useAwakeningTimeline';
import { useIntroAudio } from '@/features/awakening/hooks/useIntroAudio';
import { NeuralScene } from '@/features/awakening/scenes/NeuralScene';
import { NoodleScene } from '@/features/awakening/scenes/NoodleScene';
import { ThoughtScene } from '@/features/awakening/scenes/ThoughtScene';
import { WordmarkScene } from '@/features/awakening/scenes/WordmarkScene';
import { TimelineCueId } from '@/features/awakening/types';
import {
  triggerLightHaptic,
  triggerMediumHaptic,
  triggerSelectionHaptic,
} from '@/lib/haptics';
import { useOnboardingStore } from '@/store/onboardingStore';
import { colors } from '@/theme';

export function AwakeningSequence() {
  const router = useRouter();
  const reducedMotion = Boolean(useReducedMotion());

  const markIntroCompleted = useOnboardingStore((s) => s.markIntroCompleted);
  const toggleSoundMuted = useOnboardingStore((s) => s.toggleSoundMuted);

  const { ready, soundMuted, playCue, fadeOutCue, stopAll } = useIntroAudio();

  const [doodlesActive, setDoodlesActive] = useState(true);
  const [neuralActive, setNeuralActive] = useState(false);
  const navigatingRef = useRef(false);

  const handleCue = useCallback(
    (cue: TimelineCueId) => {
      switch (cue) {
        case 'wordmark_sweep':
          playCue('wordmark_sweep');
          break;
        case 'scene_swoosh':
          playCue('scene_swoosh');
          break;
        case 'noodle_pop':
          setDoodlesActive(false);
          playCue('noodle_pop');
          void triggerLightHaptic(reducedMotion);
          break;
        case 'noodle_idle':
          playCue('noodle_idle');
          break;
        case 'noodle_jump':
          playCue('noodle_jump');
          void triggerLightHaptic(reducedMotion);
          break;
        case 'noodle_fall':
          playCue('noodle_fall');
          break;
        case 'noodle_fall_fade':
          fadeOutCue('noodle_fall', 250);
          break;
        case 'natural_ignite':
          setNeuralActive(true);
          playCue('natural_ignite');
          break;
        case 'neural_haptic':
          void triggerSelectionHaptic(reducedMotion);
          break;
        case 'cta_arrive':
          playCue('cta_arrive');
          void triggerLightHaptic(reducedMotion);
          break;
        default:
          break;
      }
    },
    [playCue, fadeOutCue, reducedMotion]
  );

  const { elapsedMs, isCtaVisible, stopTimeline } = useAwakeningTimeline({
    ready,
    reducedMotion,
    onCue: handleCue,
    onPauseAudio: stopAll,
  });

  const handleToggleMute = useCallback(() => {
    void toggleSoundMuted();
  }, [toggleSoundMuted]);

  const handleSkip = useCallback(async () => {
    if (navigatingRef.current) return;
    navigatingRef.current = true;
    stopTimeline();
    stopAll();
    void triggerLightHaptic(reducedMotion);
    await markIntroCompleted();
    router.replace('/welcome/circuit');
  }, [stopTimeline, stopAll, reducedMotion, markIntroCompleted, router]);

  const handleStartThinking = useCallback(async () => {
    if (navigatingRef.current) return;
    navigatingRef.current = true;
    playCue('button_tap');
    fadeOutCue('natural_ignite', 180);
    void triggerMediumHaptic(reducedMotion);
    stopTimeline();
    await markIntroCompleted();
    router.replace('/welcome/circuit');
  }, [
    playCue,
    fadeOutCue,
    reducedMotion,
    stopTimeline,
    markIntroCompleted,
    router,
  ]);

  return (
    <View style={styles.root}>
      {/* Layer 1 (Back): Scene D — Neural Ignition & CTA */}
      <NeuralScene
        elapsedMs={elapsedMs}
        reducedMotion={reducedMotion}
        active={neuralActive}
        ctaVisible={isCtaVisible}
        onStartThinking={() => void handleStartThinking()}
      />

      {/* Layer 2: Scene C — Meet Noodle */}
      <NoodleScene elapsedMs={elapsedMs} reducedMotion={reducedMotion} />

      {/* Layer 3: Scene B — The Wandering Mind */}
      <ThoughtScene
        elapsedMs={elapsedMs}
        reducedMotion={reducedMotion}
        active={doodlesActive}
      />

      {/* Layer 4 (Front): Scene A — The Silence */}
      <WordmarkScene elapsedMs={elapsedMs} reducedMotion={reducedMotion} />

      {/* Persistent Discreet Top Controls */}
      <AwakeningControls
        muted={soundMuted}
        hideSkip={isCtaVisible}
        onToggleMute={handleToggleMute}
        onSkip={() => void handleSkip()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background.primary,
    overflow: 'hidden',
  },
});
