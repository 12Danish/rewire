import { Href, Redirect, useRouter } from 'expo-router';
import React, { useMemo } from 'react';

import {
  formatElapsedClock,
  StageCompletionContract,
} from '@/games/core';
import { parseGuestCircuitResult } from '@/games/circuit/types';
import { StageCompletionCelebration } from '@/games/shared/components';
import { useOnboardingStore } from '@/store/onboardingStore';

export default function FirstSparkScreen() {
  const router = useRouter();
  const guestResultJson = useOnboardingStore((s) => s.guestResultJson);

  const result = useMemo(
    () => parseGuestCircuitResult(guestResultJson),
    [guestResultJson]
  );

  if (!result) {
    return <Redirect href="/welcome/circuit" />;
  }

  const contract: StageCompletionContract = {
    sessionId: result.attemptId,
    stageNumber: 1,
    stageLabel: 'STAGE 01',
    stageDisplayName: 'circuit.',
    gameType: 'circuit',
    earnedStars: result.earnedStars,
    maxStars: 3,
    earnedXp: result.provisionalXp,
    headline: 'You made the connection.',
    subtitle: 'Every move counted. Save your progress to unlock Stage 2.',
    metrics: [
      { label: 'Moves', value: String(result.moveCount) },
      { label: 'Time', value: formatElapsedClock(result.elapsedMs) },
      { label: 'Rating', value: `${result.earnedStars}/3` },
    ],
    isProvisional: true,
    nextStageAvailable: true,
  };

  return (
    <StageCompletionCelebration
      contract={contract}
      primaryLabel={'Continue \u2192'}
      secondaryLabel="Return to map"
      onContinue={() => router.replace('/welcome/preview' as Href)}
      onReturnToMap={() => router.replace('/welcome/preview' as Href)}
    />
  );
}
