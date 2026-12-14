import { Href, useRouter } from 'expo-router';
import React, { useCallback } from 'react';

import {
  CircuitCompletionResult,
  CircuitGameScreen,
  serializeGuestCircuitResult,
} from '@/games/circuit';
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

  return <CircuitGameScreen onComplete={handleComplete} />;
}
