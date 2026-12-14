import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { GuestSyncResponse, syncGuestSignalApi } from '@/api/client';
import { parseGuestCircuitResult } from '@/games/circuit/types';

export const ONBOARDING_STORAGE_KEYS = {
  INTRO_COMPLETED: 'rewire:intro_completed:v1',
  GUEST_STAGE1_RESULT: 'rewire:guest_stage1_result:v2',
  GUEST_RESULT_SYNCED: 'rewire:guest_result_synced:v1',
  CIRCUIT_TUTORIAL_DONE: 'rewire:circuit_tutorial_done:v1',
  SOUND_MUTED: 'rewire:sound_muted:v1',
} as const;

interface OnboardingState {
  hydrated: boolean;
  introCompleted: boolean;
  circuitTutorialDone: boolean;
  soundMuted: boolean;
  guestResultJson: string | null;
  guestResultSynced: boolean;

  hydrate: () => Promise<void>;
  markIntroCompleted: () => Promise<void>;
  markCircuitTutorialDone: () => Promise<void>;
  setSoundMuted: (muted: boolean) => Promise<void>;
  toggleSoundMuted: () => Promise<boolean>;
  setGuestResultJson: (json: string) => Promise<void>;
  markGuestResultSynced: () => Promise<void>;
  syncPendingGuestResult: (token: string) => Promise<GuestSyncResponse | null>;
  clearSyncedGuestResult: () => Promise<void>;
  resetForDev: () => Promise<void>;
}

let inFlightGuestSync: Promise<GuestSyncResponse | null> | null = null;

export const useOnboardingStore = create<OnboardingState>((set, get) => ({
  hydrated: false,
  introCompleted: false,
  circuitTutorialDone: false,
  soundMuted: false,
  guestResultJson: null,
  guestResultSynced: false,

  hydrate: async () => {
    if (get().hydrated) return;
    try {
      const entries = await AsyncStorage.multiGet([
        ONBOARDING_STORAGE_KEYS.INTRO_COMPLETED,
        ONBOARDING_STORAGE_KEYS.CIRCUIT_TUTORIAL_DONE,
        ONBOARDING_STORAGE_KEYS.SOUND_MUTED,
        ONBOARDING_STORAGE_KEYS.GUEST_STAGE1_RESULT,
        ONBOARDING_STORAGE_KEYS.GUEST_RESULT_SYNCED,
      ]);

      const map = new Map<string, string | null>(entries);
      set({
        hydrated: true,
        introCompleted: map.get(ONBOARDING_STORAGE_KEYS.INTRO_COMPLETED) === 'true',
        circuitTutorialDone:
          map.get(ONBOARDING_STORAGE_KEYS.CIRCUIT_TUTORIAL_DONE) === 'true',
        soundMuted: map.get(ONBOARDING_STORAGE_KEYS.SOUND_MUTED) === 'true',
        guestResultJson:
          map.get(ONBOARDING_STORAGE_KEYS.GUEST_STAGE1_RESULT) ?? null,
        guestResultSynced:
          map.get(ONBOARDING_STORAGE_KEYS.GUEST_RESULT_SYNCED) === 'true',
      });
    } catch {
      set({ hydrated: true });
    }
  },

  markIntroCompleted: async () => {
    set({ introCompleted: true });
    try {
      await AsyncStorage.setItem(
        ONBOARDING_STORAGE_KEYS.INTRO_COMPLETED,
        'true'
      );
    } catch {
      // non-fatal storage error
    }
  },

  markCircuitTutorialDone: async () => {
    if (get().circuitTutorialDone) return;
    set({ circuitTutorialDone: true });
    try {
      await AsyncStorage.setItem(
        ONBOARDING_STORAGE_KEYS.CIRCUIT_TUTORIAL_DONE,
        'true'
      );
    } catch {
      // non-fatal storage error
    }
  },

  setSoundMuted: async (muted: boolean) => {
    set({ soundMuted: muted });
    try {
      await AsyncStorage.setItem(
        ONBOARDING_STORAGE_KEYS.SOUND_MUTED,
        muted ? 'true' : 'false'
      );
    } catch {
      // non-fatal
    }
  },

  toggleSoundMuted: async () => {
    const next = !get().soundMuted;
    await get().setSoundMuted(next);
    return next;
  },

  setGuestResultJson: async (json: string) => {
    set({ guestResultJson: json, guestResultSynced: false });
    try {
      await AsyncStorage.multiSet([
        [ONBOARDING_STORAGE_KEYS.GUEST_STAGE1_RESULT, json],
        [ONBOARDING_STORAGE_KEYS.GUEST_RESULT_SYNCED, 'false'],
      ]);
    } catch {
      // non-fatal
    }
  },

  markGuestResultSynced: async () => {
    set({ guestResultSynced: true });
    try {
      await AsyncStorage.setItem(
        ONBOARDING_STORAGE_KEYS.GUEST_RESULT_SYNCED,
        'true'
      );
    } catch {
      // non-fatal
    }
  },

  syncPendingGuestResult: async (token: string) => {
    if (inFlightGuestSync) {
      return inFlightGuestSync;
    }

    const { guestResultJson, guestResultSynced } = get();
    if (!token || guestResultSynced || !guestResultJson) {
      return null;
    }

    const parsed = parseGuestCircuitResult(guestResultJson);
    if (!parsed) {
      return null;
    }

    inFlightGuestSync = (async () => {
      try {
        // Temporary compatible bridge until Milestone C switches sync-guest to full Circuit replay validation
        const equivalentCorrect =
          parsed.earnedStars === 3 ? 7 : parsed.earnedStars === 2 ? 4 : 2;
        const res = await syncGuestSignalApi(token, {
          attempt_id: parsed.attemptId,
          exercise_id: 'signal',
          exercise_version: parsed.puzzleVersion ?? 1,
          rounds_total: 7,
          rounds_correct: equivalentCorrect,
          duration_ms: Math.max(2000, Math.min(600000, parsed.elapsedMs)),
        });
        await get().markGuestResultSynced();
        return res;
      } catch {
        // Keep guestResultSynced=false so authStore/home can retry safely
        return null;
      } finally {
        inFlightGuestSync = null;
      }
    })();

    return inFlightGuestSync;
  },

  clearSyncedGuestResult: async () => {
    set({ guestResultJson: null, guestResultSynced: false });
    try {
      await AsyncStorage.multiRemove([
        ONBOARDING_STORAGE_KEYS.GUEST_STAGE1_RESULT,
        ONBOARDING_STORAGE_KEYS.GUEST_RESULT_SYNCED,
      ]);
    } catch {
      // non-fatal
    }
  },

  resetForDev: async () => {
    set({
      introCompleted: false,
      circuitTutorialDone: false,
      guestResultJson: null,
      guestResultSynced: false,
    });
    try {
      await AsyncStorage.multiRemove([
        ONBOARDING_STORAGE_KEYS.INTRO_COMPLETED,
        ONBOARDING_STORAGE_KEYS.CIRCUIT_TUTORIAL_DONE,
        ONBOARDING_STORAGE_KEYS.GUEST_STAGE1_RESULT,
        ONBOARDING_STORAGE_KEYS.GUEST_RESULT_SYNCED,
      ]);
    } catch {
      // non-fatal
    }
  },
}));
