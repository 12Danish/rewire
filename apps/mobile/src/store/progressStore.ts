import { create } from 'zustand';

import {
  CompleteStageResponse,
  DiagnosticProfileResponse,
  DiagnosticSubmitPayload,
  StatsResponse,
  TimelineResponse,
  completeStageApi,
  fetchStatsApi,
  fetchTimelineApi,
  submitDiagnosticApi,
} from '@/api/client';
import { useAuthStore } from '@/store/authStore';

export interface PendingStageCelebration {
  stageNumber: number;
  score: number;
  pointsEarned: number;
}

interface ProgressState {
  diagnostic: DiagnosticProfileResponse | null;
  timeline: TimelineResponse | null;
  stats: StatsResponse | null;
  lastCompletion: CompleteStageResponse | null;
  pendingCelebration: PendingStageCelebration | null;
  loading: boolean;
  error: string | null;

  submitDiagnostic: (
    payload: DiagnosticSubmitPayload
  ) => Promise<DiagnosticProfileResponse>;
  loadTimeline: () => Promise<void>;
  loadStats: () => Promise<void>;
  completeStage: (
    stageNumber: number,
    score: number
  ) => Promise<CompleteStageResponse>;
  consumeCelebration: () => void;
  resetProgress: () => void;
}

export const useProgressStore = create<ProgressState>((set) => ({
  diagnostic: null,
  timeline: null,
  stats: null,
  lastCompletion: null,
  pendingCelebration: null,
  loading: false,
  error: null,

  submitDiagnostic: async (payload) => {
    const token = useAuthStore.getState().token;
    if (!token) throw new Error('Not authenticated');

    set({ loading: true, error: null });
    try {
      const profile = await submitDiagnosticApi(token, payload);
      useAuthStore.getState().markDiagnosticCompleted();
      set({ diagnostic: profile, loading: false });
      return profile;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to save diagnostic';
      set({ loading: false, error: message });
      throw err;
    }
  },

  loadTimeline: async () => {
    const token = useAuthStore.getState().token;
    if (!token) return;

    set({ loading: true, error: null });
    try {
      const timeline = await fetchTimelineApi(token);
      set({ timeline, loading: false });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load timeline';
      set({ loading: false, error: message });
    }
  },

  loadStats: async () => {
    const token = useAuthStore.getState().token;
    if (!token) return;

    try {
      const stats = await fetchStatsApi(token);
      set({ stats });
    } catch {
      // non-blocking
    }
  },

  completeStage: async (stageNumber, score) => {
    const token = useAuthStore.getState().token;
    if (!token) throw new Error('Not authenticated');

    set({ loading: true, error: null });
    try {
      const result = await completeStageApi(token, stageNumber, score);
      const [timeline, stats] = await Promise.all([
        fetchTimelineApi(token),
        fetchStatsApi(token),
      ]);
      set({
        lastCompletion: result,
        pendingCelebration: {
          stageNumber: result.stage_number,
          score: result.score,
          pointsEarned: result.points_earned,
        },
        timeline,
        stats,
        loading: false,
      });
      return result;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to record stage attempt';
      set({ loading: false, error: message });
      throw err;
    }
  },

  consumeCelebration: () => set({ pendingCelebration: null }),

  resetProgress: () =>
    set({
      diagnostic: null,
      timeline: null,
      stats: null,
      lastCompletion: null,
      pendingCelebration: null,
      error: null,
    }),
}));
