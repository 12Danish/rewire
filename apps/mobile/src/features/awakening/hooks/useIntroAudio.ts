import { Asset } from 'expo-asset';
import { useCallback, useEffect, useState } from 'react';

import { NOODLE_SPRITES } from '@/features/awakening/constants';
import { SoundCueKey } from '@/features/awakening/types';
import { soundController } from '@/lib/soundController';
import { useOnboardingStore } from '@/store/onboardingStore';

const PRELOAD_TIMEOUT_MS = 1200;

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
      soundController.preloadAll().catch(() => undefined),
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
