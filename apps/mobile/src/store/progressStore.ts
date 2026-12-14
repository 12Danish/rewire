import { create } from 'zustand';

import {
  CircuitSubmissionPayload,
  CompleteStageResponse,
  DiagnosticProfileResponse,
  DiagnosticSubmitPayload,
  StatsResponse,
  TimelineResponse,
  ackAchievementsApi,
  completeStageApi,
  fetchStatsApi,
  fetchTimelineApi,
  submitDiagnosticApi,
} from '@/api/client';
import { generateUuidV4 } from '@/lib/uuid';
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
  statsError: string | null;
  error: string | null;

  submitDiagnostic: (
    payload: DiagnosticSubmitPayload
  ) => Promise<DiagnosticProfileResponse>;
  loadTimeline: () => Promise<void>;
  loadStats: () => Promise<void>;
  completeStage: (
    stageNumber: number,
    score: number,
    options?: {
      idempotencyKey?: string;
      circuit?: CircuitSubmissionPayload;
    }
  ) => Promise<CompleteStageResponse>;
  skipStage: (stageNumber: number) => Promise<CompleteStageResponse>;
  ackAchievements: (achievementIds: string[]) => Promise<void>;
  consumeCelebration: () => void;
  resetProgress: () => void;
}

let timelineInFlight: Promise<void> | null = null;
let statsInFlight: Promise<void> | null = null;

export const useProgressStore = create<ProgressState>((set, get) => ({
  diagnostic: null,
  timeline: null,
  stats: null,
  lastCompletion: null,
  pendingCelebration: null,
  loading: false,
  statsError: null,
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
    if (timelineInFlight) return timelineInFlight;

    if (get().timeline === null) {
      set({ loading: true, error: null });
    } else {
      set({ error: null });
    }

    timelineInFlight = (async () => {
      try {
        const timeline = await fetchTimelineApi(token);
        useAuthStore.getState().syncUserMetrics({
          clarityPoints: timeline.clarity_points,
          streakDays: timeline.streak_days,
        });
        set({ timeline, loading: false });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to load timeline';
        set({ loading: false, error: message });
      } finally {
        timelineInFlight = null;
      }
    })();

    return timelineInFlight;
  },

  loadStats: async () => {
    const token = useAuthStore.getState().token;
    if (!token) return;
    if (statsInFlight) return statsInFlight;

    set({ statsError: null });
    statsInFlight = (async () => {
      try {
        const stats = await fetchStatsApi(token);
        useAuthStore.getState().syncUserMetrics({
          clarityPoints: stats.total_xp,
          streakDays: stats.current_streak,
        });
        set({ stats, statsError: null });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to load cognitive stats';
        set({ statsError: message });
      } finally {
        statsInFlight = null;
      }
    })();

    return statsInFlight;
  },

  completeStage: async (stageNumber, score, options) => {
    const token = useAuthStore.getState().token;
    if (!token) throw new Error('Not authenticated');

    const idempotencyKey = options?.idempotencyKey ?? generateUuidV4();
    set({ loading: true, error: null });
    try {
      const result = await completeStageApi(
        token,
        stageNumber,
        score,
        idempotencyKey,
        options?.circuit
      );
      useAuthStore.getState().syncUserMetrics({
        clarityPoints: result.total_clarity_points,
        streakDays: result.streak_days,
      });
      const [timeline, stats] = await Promise.all([
        fetchTimelineApi(token),
        fetchStatsApi(token),
      ]);
      set({
        lastCompletion: result,
        pendingCelebration:
          result.earned_stars > 0
            ? {
                stageNumber: result.stage_number,
                score: result.score,
                pointsEarned: result.points_earned,
              }
            : null,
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

  skipStage: async (stageNumber) => {
    const token = useAuthStore.getState().token;
    if (!token) throw new Error('Not authenticated');

    const idempotencyKey = generateUuidV4();
    set({ loading: true, error: null });
    try {
      const result = await completeStageApi(
        token,
        stageNumber,
        0,
        idempotencyKey,
        undefined,
        true
      );
      const timeline = await fetchTimelineApi(token);
      set({
        timeline,
        pendingCelebration: null,
        loading: false,
      });
      return result;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to skip stage';
      set({ loading: false, error: message });
      throw err;
    }
  },

  ackAchievements: async (achievementIds: string[]) => {
    const token = useAuthStore.getState().token;
    if (!token || achievementIds.length === 0) return;
    try {
      await ackAchievementsApi(token, achievementIds);
    } catch {
      // non-blocking acknowledgement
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
      statsError: null,
      error: null,
    }),
}));
