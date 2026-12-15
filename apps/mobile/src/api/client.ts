import Constants from 'expo-constants';
import { Platform } from 'react-native';

function resolveApiBaseUrl(): string {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, '');
  }

  // On native LAN mode, reuse the Metro host IP automatically
  if (Platform.OS !== 'web') {
    const hostUri = Constants.expoConfig?.hostUri;
    if (hostUri) {
      const host = hostUri.split(':')[0];
      if (
        host &&
        host !== 'localhost' &&
        host !== '127.0.0.1' &&
        !host.includes('ngrok') &&
        !host.includes('exp.direct')
      ) {
        return `http://${host}:8000`;
      }
    }
    if (Platform.OS === 'android') {
      return 'http://10.0.2.2:8000';
    }
  }

  return 'http://localhost:8000';
}

export function getDeviceTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

const API_BASE_URL = resolveApiBaseUrl();

export interface HealthResponse {
  status: string;
  service: string;
  db: string;
}

export interface AuthUser {
  id: string;
  email: string;
  display_name: string;
  timezone_name: string;
  is_verified: boolean;
  is_lifetime_pro: boolean;
  clarity_points: number;
  streak_days: number;
  has_completed_diagnostic: boolean;
}

export interface UpdateProfilePayload {
  display_name?: string;
  timezone_name?: string;
}

export interface RequestCodeResponse {
  requires_code: boolean;
  email_sent: boolean;
  access_token: string | null;
  user: AuthUser | null;
  dev_code: string | null;
}

export interface VerifyCodeResponse {
  access_token: string;
  user: AuthUser;
}

export interface DiagnosticSubmitPayload {
  ai_frequency: string;
  blank_page_friction: string;
  rustiest_skill: 'focus' | 'logic' | 'synthesis';
  daily_goal: string;
}

export interface DiagnosticProfileResponse {
  baseline_score: number;
  weakest_pillar: string;
  pillar_label: string;
  summary: string;
  answers: Record<string, string>;
}

export type StageStatus = 'completed' | 'skipped' | 'current' | 'locked' | 'pro_locked';

export interface StageNode {
  stage_number: number;
  exercise_id?: string | null;
  title: string;
  subtitle: string;
  pillar: 'focus' | 'logic' | 'synthesis';
  duration_label: string;
  xp_reward: number;
  requires_pro: boolean;
  status: StageStatus;
  best_score: number | null;
  best_stars?: number;
  max_stars?: number;
  difficulty?: string;
}

export interface TimelineResponse {
  clarity_points: number;
  streak_days: number;
  longest_streak: number;
  is_lifetime_pro: boolean;
  baseline_score: number;
  clarity_score: number;
  mental_power_gain_pct: number;
  completed_stages_count: number;
  total_stars: number;
  max_stars: number;
  weekly_free_used: number;
  weekly_free_limit: number;
  should_show_paywall: boolean;
  stages: StageNode[];
}

export interface SkillContributionItem {
  dimension: string;
  name: string;
  points: number;
}

export interface AchievementUnlockItem {
  id: string;
  name: string;
  description: string;
  icon_key: string;
}

export interface CompleteStageResponse {
  stage_number: number;
  score: number;
  earned_stars: number;
  max_stars: number;
  points_earned: number;
  cognitive_points_earned: number;
  skill_contributions: SkillContributionItem[];
  is_replay_without_gain: boolean;
  newly_unlocked_achievements: AchievementUnlockItem[];
  total_clarity_points: number;
  streak_days: number;
  clarity_score: number;
  mental_power_gain_pct: number;
  should_show_paywall: boolean;
}

export interface CheckoutSessionResponse {
  session_id: string;
  checkout_url: string;
}

export interface BillingStatusResponse {
  is_lifetime_pro: boolean;
  payment_status: string | null;
  amount_cents: number;
}

export interface DailyXpPoint {
  date: string;
  day_label: string;
  xp: number;
  status: 'completed' | 'today' | 'missed' | 'future';
  is_today: boolean;
  is_future: boolean;
}

export type CognitiveDimensionKey =
  | 'logical_reasoning'
  | 'problem_solving'
  | 'focus_attention'
  | 'working_memory'
  | 'critical_thinking'
  | 'creative_thinking';

export interface CognitiveDimensionStat {
  dimension: CognitiveDimensionKey;
  name: string;
  short_label: string;
  description: string;
  current_score: number | null;
  previous_week_score: number | null;
  baseline_score: number | null;
  assessed: boolean;
  exercise_count: number;
  min_exercises: number;
  exposure: number;
  min_exposure: number;
  training_points: number;
}

export interface CognitiveProfilePayload {
  scoring_version: number;
  assessed_count: number;
  total_dimensions: number;
  chapter1_completed: number;
  chapter1_total: number;
  has_weekly_comparison: boolean;
  has_baseline: boolean;
  insight: string | null;
  tooltip: string;
  dimensions: CognitiveDimensionStat[];
}

export interface AchievementItem {
  id: string;
  name: string;
  description: string;
  condition_type: string;
  threshold: number;
  icon_key: string;
  display_order: number;
  unlocked: boolean;
  unlocked_at: string | null;
  unlock_source: string | null;
  celebrated: boolean;
  progress_value: number;
}

export interface StatsResponse {
  display_name: string;
  email: string;
  member_since: string;
  is_lifetime_pro: boolean;
  current_chapter_label: string;
  total_xp: number;
  total_workouts: number;
  total_stars: number;
  max_stars: number;
  current_streak: number;
  longest_streak: number;
  checkin_dates: string[];
  weekly_xp: DailyXpPoint[];
  week_total_xp: number;
  streak_strip: DailyXpPoint[];
  cognitive_profile: CognitiveProfilePayload;
  achievements: AchievementItem[];
}

export interface CircuitMovePayload {
  row: number;
  col: number;
}

export interface CircuitSubmissionPayload {
  puzzle_id: string;
  puzzle_version: number;
  moves: readonly CircuitMovePayload[];
  elapsed_ms: number;
}

export interface EchoRoundSubmissionPayload {
  round_index: number;
  recalled_nodes: readonly string[];
}

export interface EchoSubmissionApiPayload {
  challenge_id: string;
  config_version: number;
  elapsed_ms: number;
  rounds: readonly EchoRoundSubmissionPayload[];
}

export interface GuestSyncPayload {
  attempt_id: string;
  game_type: 'circuit';
  puzzle_id: string;
  puzzle_version: number;
  moves: readonly CircuitMovePayload[];
  elapsed_ms: number;
  skipped?: boolean;
}

export interface GuestSyncResponse {
  synced: boolean;
  applied: boolean;
  reason: string;
  stage_number: number;
  score: number | null;
  points_awarded: number;
  total_clarity_points: number;
  streak_days: number;
}

const DEFAULT_TIMEOUT_MS = 20_000;
/** The server sends the email before it answers, so allow more time. */
const EMAIL_TIMEOUT_MS = 30_000;
/** App launch waits on this call behind a spinner. */
const LAUNCH_TIMEOUT_MS = 10_000;

const CONNECTION_ERROR_MESSAGE =
  "Can't connect right now. Check your internet and try again.";

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(__DEV__ ? { 'bypass-tunnel-reminder': 'true' } : {}),
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  // The timer covers the whole exchange, including reading the body
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;
  let body: string;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
      signal: controller.signal,
    });
    body = await response.text();
  } catch {
    throw new Error(CONNECTION_ERROR_MESSAGE);
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    let message = response.statusText || `Request failed (${response.status})`;
    let hasJsonDetail = false;
    try {
      const data = JSON.parse(body);
      if (typeof data?.detail === 'string') {
        message = data.detail;
        hasJsonDetail = true;
      } else if (typeof data?.detail?.message === 'string') {
        message = data.detail.message;
        hasJsonDetail = true;
      } else if (Array.isArray(data?.detail) && data.detail[0]?.msg) {
        message = data.detail[0].msg;
        hasJsonDetail = true;
      }
    } catch {
      // non-JSON gateway response (e.g., tunnel HTML 502 page)
    }

    if (
      !hasJsonDetail &&
      (response.status === 502 || response.status === 503 || response.status === 504)
    ) {
      message = CONNECTION_ERROR_MESSAGE;
    }

    const err = new Error(message) as Error & { status?: number };
    err.status = response.status;
    throw err;
  }

  return JSON.parse(body) as T;
}

export function fetchHealth(): Promise<HealthResponse> {
  return apiFetch<HealthResponse>('/health');
}

export function requestMagicCode(email: string): Promise<RequestCodeResponse> {
  return apiFetch<RequestCodeResponse>(
    '/auth/request-code',
    {
      method: 'POST',
      body: JSON.stringify({ email }),
    },
    null,
    EMAIL_TIMEOUT_MS
  );
}

export function verifyMagicCode(
  email: string,
  code: string
): Promise<VerifyCodeResponse> {
  return apiFetch<VerifyCodeResponse>('/auth/verify-code', {
    method: 'POST',
    body: JSON.stringify({ email, code }),
  });
}

export function fetchMe(token: string): Promise<AuthUser> {
  return apiFetch<AuthUser>(
    '/auth/me',
    { method: 'GET' },
    token,
    LAUNCH_TIMEOUT_MS
  );
}

export function updateProfileApi(
  token: string,
  payload: UpdateProfilePayload
): Promise<AuthUser> {
  return apiFetch<AuthUser>(
    '/auth/profile',
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
    token
  );
}

export function submitDiagnosticApi(
  token: string,
  payload: DiagnosticSubmitPayload
): Promise<DiagnosticProfileResponse> {
  return apiFetch<DiagnosticProfileResponse>(
    '/onboarding/diagnostic',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    token
  );
}

export function fetchTimelineApi(token: string): Promise<TimelineResponse> {
  const tz = encodeURIComponent(getDeviceTimezone());
  return apiFetch<TimelineResponse>(
    `/progress/timeline?tz=${tz}`,
    { method: 'GET' },
    token
  );
}

export function completeStageApi(
  token: string,
  stageNumber: number,
  score: number,
  idempotencyKey?: string,
  circuit?: CircuitSubmissionPayload,
  skipped?: boolean,
  echo?: EchoSubmissionApiPayload
): Promise<CompleteStageResponse> {
  return apiFetch<CompleteStageResponse>(
    `/progress/stages/${stageNumber}/complete`,
    {
      method: 'POST',
      body: JSON.stringify({
        score,
        idempotency_key: idempotencyKey ?? null,
        tz: getDeviceTimezone(),
        ...(circuit ? { circuit } : {}),
        ...(echo ? { echo } : {}),
        ...(skipped ? { skipped: true } : {}),
      }),
    },
    token
  );
}

export function createCheckoutSessionApi(
  token: string,
  returnUrl?: string
): Promise<CheckoutSessionResponse> {
  return apiFetch<CheckoutSessionResponse>(
    '/billing/checkout-session',
    {
      method: 'POST',
      body: JSON.stringify({ return_url: returnUrl ?? null }),
    },
    token
  );
}

export function confirmCheckoutSessionApi(
  token: string,
  sessionId: string
): Promise<BillingStatusResponse> {
  return apiFetch<BillingStatusResponse>(
    '/billing/confirm-session',
    {
      method: 'POST',
      body: JSON.stringify({ session_id: sessionId }),
    },
    token
  );
}

export function fetchBillingStatusApi(
  token: string
): Promise<BillingStatusResponse> {
  return apiFetch<BillingStatusResponse>(
    '/billing/status',
    { method: 'GET' },
    token
  );
}

export function fetchStatsApi(token: string): Promise<StatsResponse> {
  const tz = encodeURIComponent(getDeviceTimezone());
  return apiFetch<StatsResponse>(
    `/progress/stats?tz=${tz}`,
    { method: 'GET' },
    token
  );
}

export function ackAchievementsApi(
  token: string,
  achievementIds: string[]
): Promise<{ acknowledged: number }> {
  return apiFetch<{ acknowledged: number }>(
    '/progress/achievements/ack',
    {
      method: 'POST',
      body: JSON.stringify({ achievement_ids: achievementIds }),
    },
    token
  );
}

export function syncGuestCircuitApi(
  token: string,
  payload: GuestSyncPayload
): Promise<GuestSyncResponse> {
  return apiFetch<GuestSyncResponse>(
    '/progress/sync-guest',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    token
  );
}
