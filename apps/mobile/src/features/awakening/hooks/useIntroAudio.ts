import { Asset } from 'expo-asset';
import { useCallback, useEffect, useState } from 'react';

import { NOODLE_SPRITES } from '@/features/awakening/constants';
import { SoundCueKey } from '@/features/awakening/types';
import { soundController } from '@/lib/soundController';
import { useOnboardingStore } from '@/store/onboardingStore';

const PRELOAD_TIMEOUT_MS = 1200;

/** Only the intro's own sounds; each game loads its sounds when it opens. */
const INTRO_CUES: SoundCueKey[] = [
  'wordmark_sweep',
  'scene_swoosh',
  'noodle_pop',
  'noodle_idle',
  'noodle_jump',
  'noodle_fall',
  'natural_ignite',
  'cta_arrive',
  'button_tap',
];

export function useIntroAudio() {
  const [ready, setReady] = useState(false);
  const soundMuted = useOnboardingStore((s) => s.soundMuted);

  useEffect(() => {
    soundController.setMuted(soundMuted);
  }, [soundMuted]);

  useEffect(() => {
    let mounted = true;
    const timeout = setTimeout(() => {
      if (mounted) setReady(true);
    }, PRELOAD_TIMEOUT_MS);

    Promise.all([
      Asset.loadAsync(Object.values(NOODLE_SPRITES)).catch(() => []),
      soundController.preloadCues(INTRO_CUES).catch(() => undefined),
    ]).finally(() => {
      clearTimeout(timeout);
      if (mounted) setReady(true);
    });

    return () => {
      mounted = false;
      clearTimeout(timeout);
      soundController.stopAll();
    };
  }, []);

  const playCue = useCallback((key: SoundCueKey) => {
    soundController.play(key);
  }, []);

  const fadeOutCue = useCallback((key: SoundCueKey, durationMs = 240) => {
    soundController.fadeOut(key, durationMs);
  }, []);

  const stopAll = useCallback(() => {
    soundController.stopAll();
  }, []);

  return {
    ready,
    soundMuted,
    playCue,
    fadeOutCue,
    stopAll,
  };
}
