import { Href, useRouter } from 'expo-router';
import React, { useCallback } from 'react';

import {
  CircuitCompletionResult,
  CircuitGameScreen,
  parseGuestCircuitResult,
  serializeGuestCircuitResult,
  serializeGuestCircuitSkipped,
} from '@/games/circuit';
import { generateUuidV4 } from '@/lib/uuid';
import { useOnboardingStore } from '@/store/onboardingStore';

export default function GuestCircuitScreen() {
  const router = useRouter();
  const setGuestResultJson = useOnboardingStore((s) => s.setGuestResultJson);

  const handleComplete = useCallback(
    async (result: CircuitCompletionResult) => {
      await setGuestResultJson(serializeGuestCircuitResult(result));
      router.replace('/welcome/spark' as Href);
    },
    [setGuestResultJson, router]
  );

  const handleSkipOrHome = useCallback(async () => {
    const existing = parseGuestCircuitResult(
      useOnboardingStore.getState().guestResultJson
    );
    if (!existing || existing.skipped || existing.earnedStars === 0) {
      await setGuestResultJson(serializeGuestCircuitSkipped(generateUuidV4()));
    }
    router.replace('/welcome/preview' as Href);
  }, [setGuestResultJson, router]);

  return (
    <CircuitGameScreen
      onExit={handleSkipOrHome}
      onSkip={handleSkipOrHome}
      onComplete={handleComplete}
    />
  );
}
