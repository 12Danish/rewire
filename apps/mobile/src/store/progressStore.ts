import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import {
  CircuitSubmissionPayload,
  CompleteStageResponse,
  DiagnosticProfileResponse,
  DiagnosticSubmitPayload,
  EchoSubmissionApiPayload,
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

const PENDING_SUBMISSIONS_KEY = 'rewire:pending_stage_submissions:v1';

interface PendingStageSubmission {
  idempotencyKey: string;
  stageNumber: number;
  score: number;
  circuit?: CircuitSubmissionPayload;
  echo?: EchoSubmissionApiPayload;
  createdAt: string;
}

async function readPendingSubmissions(): Promise<PendingStageSubmission[]> {
  try {
    const raw = await AsyncStorage.getItem(PENDING_SUBMISSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PendingStageSubmission[]) : [];
  } catch {
    return [];
  }
}

async function writePendingSubmissions(
  items: PendingStageSubmission[]
): Promise<void> {
  try {
    if (items.length === 0) {
      await AsyncStorage.removeItem(PENDING_SUBMISSIONS_KEY);
    } else {
      await AsyncStorage.setItem(
        PENDING_SUBMISSIONS_KEY,
        JSON.stringify(items.slice(-10))
      );
    }
  } catch {
    // non-fatal storage error
  }
}

async function upsertPendingSubmission(
  entry: PendingStageSubmission
): Promise<void> {
  const existing = await readPendingSubmissions();
  const filtered = existing.filter(
    (item) => item.idempotencyKey !== entry.idempotencyKey
  );
  filtered.push(entry);
  await writePendingSubmissions(filtered);
}

async function removePendingSubmission(idempotencyKey: string): Promise<void> {
  const existing = await readPendingSubmissions();
  const next = existing.filter(
    (item) => item.idempotencyKey !== idempotencyKey
  );
  if (next.length !== existing.length) {
    await writePendingSubmissions(next);
  }
}

async function flushPendingSubmissions(token: string): Promise<void> {
  const pending = await readPendingSubmissions();
  if (pending.length === 0) return;

  const remaining: PendingStageSubmission[] = [];
  for (const item of pending) {
    try {
      await completeStageApi(
        token,
        item.stageNumber,
        item.score,
        item.idempotencyKey,
        item.circuit,
        false,
        item.echo
      );
    } catch (err) {
      const status = (err as { status?: number })?.status;
      // Drop permanently rejected payloads (4xx), keep transient network/5xx errors
      if (!status || status >= 500) {
        remaining.push(item);
      }
    }
  }
  await writePendingSubmissions(remaining);
}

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
      echo?: EchoSubmissionApiPayload;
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
        await flushPendingSubmissions(token);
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
    if (score > 0) {
      await upsertPendingSubmission({
        idempotencyKey,
        stageNumber,
        score,
        circuit: options?.circuit,
        echo: options?.echo,
        createdAt: new Date().toISOString(),
      });
    }

    set({ loading: true, error: null });
    try {
      const result = await completeStageApi(
        token,
        stageNumber,
        score,
        idempotencyKey,
        options?.circuit,
        false,
        options?.echo
      );
      await removePendingSubmission(idempotencyKey);
      useAuthStore.getState().syncUserMetrics({
        clarityPoints: result.total_clarity_points,
        streakDays: result.streak_days,
      });
      set({ lastCompletion: result, pendingCelebration: null, loading: false });

      // Show the result now; the map and stats catch up in the background. The map
      // celebration waits for the new timeline so it plays on the updated path.
      void Promise.allSettled([
        fetchTimelineApi(token),
        fetchStatsApi(token),
      ]).then(([timeline, stats]) => {
        if (useAuthStore.getState().token !== token) return;
        if (stats.status === 'fulfilled') set({ stats: stats.value });
        if (timeline.status === 'fulfilled') {
          set({
            timeline: timeline.value,
            pendingCelebration:
              result.earned_stars > 0
                ? {
                    stageNumber: result.stage_number,
                    score: result.score,
                    pointsEarned: result.points_earned,
                  }
                : null,
          });
        }
      });
      return result;
    } catch (err) {
      const status = (err as { status?: number })?.status;
      if (status && status >= 400 && status < 500) {
        await removePendingSubmission(idempotencyKey);
      }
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

    // Optimistically update local timeline immediately so the map reflects skipped + next stage cleanly
    const prevTimeline = get().timeline;
    if (prevTimeline) {
      const nextStages = prevTimeline.stages.map((s) => {
        if (s.stage_number === stageNumber && s.status !== 'completed') {
          return { ...s, status: 'skipped' as const, best_score: 0, best_stars: 0 };
        }
        if (
          s.stage_number === stageNumber + 1 &&
          s.status === 'locked' &&
          (!s.requires_pro || prevTimeline.is_lifetime_pro)
        ) {
          return { ...s, status: 'current' as const };
        }
        return s;
      });
      set({
        timeline: {
          ...prevTimeline,
          should_show_paywall:
            !prevTimeline.is_lifetime_pro &&
            nextStages
              .filter((s) => s.stage_number <= 2)
              .every((s) => s.status === 'completed' || s.status === 'skipped'),
          stages: nextStages,
        },
        pendingCelebration: null,
        error: null,
      });
    }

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
