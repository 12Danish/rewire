import { Redirect, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';

import { AwakeningSequence } from '@/features/awakening/AwakeningSequence';
import { useAuthStore } from '@/store/authStore';
import { useOnboardingStore } from '@/store/onboardingStore';

export default function EntryScreen() {
  const { reset_intro } = useLocalSearchParams<{ reset_intro?: string }>();
  const user = useAuthStore((s) => s.user);
  const introCompleted = useOnboardingStore((s) => s.introCompleted);
  const guestResultJson = useOnboardingStore((s) => s.guestResultJson);
  const resetForDev = useOnboardingStore((s) => s.resetForDev);
  const [resetReady, setResetReady] = useState(
    !(__DEV__ && reset_intro === '1')
  );

  useEffect(() => {
    if (__DEV__ && reset_intro === '1') {
      void resetForDev().finally(() => setResetReady(true));
    }
  }, [reset_intro, resetForDev]);

  if (!resetReady) {
    return null;
  }

  if (user) {
    return (
      <Redirect
        href={
          user.has_completed_diagnostic
            ? '/(main)/home'
            : '/(onboarding)/diagnostic'
        }
      />
    );
  }

  if (introCompleted && guestResultJson) {
    return <Redirect href="/welcome/preview" />;
  }

  if (introCompleted) {
    return <Redirect href="/welcome/circuit" />;
  }

  return <AwakeningSequence />;
}
