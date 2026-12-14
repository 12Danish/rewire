import { Href, useRouter } from 'expo-router';
import React, { useCallback } from 'react';

import { SignalGame } from '@/features/games/signal/SignalGame';
import { GuestSignalResult } from '@/features/games/signal/types';
import { useOnboardingStore } from '@/store/onboardingStore';

export default function GuestSignalScreen() {
  const router = useRouter();
  const setGuestResultJson = useOnboardingStore((s) => s.setGuestResultJson);

  const handleComplete = useCallback(
    async (result: GuestSignalResult) => {
      await setGuestResultJson(JSON.stringify(result));
      router.replace('/welcome/spark' as Href);
    },
    [setGuestResultJson, router]
  );

  return <SignalGame mode="guest" onComplete={handleComplete} />;
}
