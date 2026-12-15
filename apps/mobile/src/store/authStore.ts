import { create } from 'zustand';

import {
  AuthUser,
  UpdateProfilePayload,
  fetchMe,
  requestMagicCode,
  updateProfileApi,
  verifyMagicCode,
} from '@/api/client';
import { clearToken, loadToken, saveToken } from '@/lib/storage';
import { useOnboardingStore } from '@/store/onboardingStore';

async function syncGuestAndMergeUser(
  token: string,
  user: AuthUser
): Promise<AuthUser> {
  try {
    const syncRes = await useOnboardingStore.getState().syncPendingGuestResult(token);
    if (syncRes?.applied) {
      return {
        ...user,
        clarity_points: syncRes.total_clarity_points,
        streak_days: syncRes.streak_days,
      };
    }
  } catch {
    // non-fatal: pending guest result remains in AsyncStorage for retry
  }
  return user;
}

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  pendingEmail: string | null;
  emailSent: boolean;
  devCode: string | null;
  hydrated: boolean;
  loading: boolean;
  error: string | null;

  hydrate: () => Promise<void>;
  submitEmail: (email: string) => Promise<{ requiresCode: boolean }>;
  verifyCode: (code: string) => Promise<void>;
  resendCode: () => Promise<void>;
  updateProfile: (payload: UpdateProfilePayload) => Promise<AuthUser>;
  syncUserMetrics: (metrics: {
    clarityPoints?: number;
    streakDays?: number;
  }) => void;
  markDiagnosticCompleted: () => void;
  markLifetimePro: () => void;
  logout: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  token: null,
  user: null,
  pendingEmail: null,
  emailSent: false,
  devCode: null,
  hydrated: false,
  loading: false,
  error: null,

  hydrate: async () => {
    if (get().hydrated) return;
    try {
      const saved = await loadToken();
      if (!saved) {
        set({ hydrated: true });
        return;
      }
      const user = await fetchMe(saved);
      const mergedUser = await syncGuestAndMergeUser(saved, user);
      set({ token: saved, user: mergedUser, hydrated: true });
    } catch (err) {
      // Only a rejected session signs the user out. After a network or server
      // error the saved token is kept, so the next launch can restore it.
      if ((err as { status?: number })?.status === 401) {
        await clearToken().catch(() => undefined);
      }
      set({ token: null, user: null, hydrated: true });
    }
  },

  submitEmail: async (rawEmail: string) => {
    const email = rawEmail.trim().toLowerCase();
    set({ loading: true, error: null });
    try {
      const res = await requestMagicCode(email);
      if (!res.requires_code && res.access_token && res.user) {
        await saveToken(res.access_token);
        const mergedUser = await syncGuestAndMergeUser(res.access_token, res.user);
        set({
          token: res.access_token,
          user: mergedUser,
          pendingEmail: null,
          emailSent: false,
          devCode: null,
          loading: false,
        });
        return { requiresCode: false };
      }

      set({
        pendingEmail: email,
        emailSent: res.email_sent,
        devCode: res.dev_code,
        loading: false,
      });
      return { requiresCode: true };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Something went wrong';
      set({ loading: false, error: message });
      throw err;
    }
  },

  verifyCode: async (code: string) => {
    const email = get().pendingEmail;
    if (!email) {
      throw new Error('No email pending verification.');
    }
    set({ loading: true, error: null });
    try {
      const res = await verifyMagicCode(email, code.trim());
      await saveToken(res.access_token);
      const mergedUser = await syncGuestAndMergeUser(res.access_token, res.user);
      set({
        token: res.access_token,
        user: mergedUser,
        pendingEmail: null,
        emailSent: false,
        devCode: null,
        loading: false,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Verification failed';
      set({ loading: false, error: message });
      throw err;
    }
  },

  resendCode: async () => {
    const email = get().pendingEmail;
    if (!email) return;
    await get().submitEmail(email);
  },

  updateProfile: async (payload: UpdateProfilePayload) => {
    const token = get().token;
    if (!token) throw new Error('Not authenticated');
    const updated = await updateProfileApi(token, payload);
    set({ user: updated });
    return updated;
  },

  syncUserMetrics: ({ clarityPoints, streakDays }) => {
    const current = get().user;
    if (!current) return;
    const nextClarity =
      clarityPoints !== undefined ? clarityPoints : current.clarity_points;
    const nextStreak =
      streakDays !== undefined ? streakDays : current.streak_days;
    if (
      nextClarity === current.clarity_points &&
      nextStreak === current.streak_days
    ) {
      return;
    }
    set({
      user: {
        ...current,
        clarity_points: nextClarity,
        streak_days: nextStreak,
      },
    });
  },

  markDiagnosticCompleted: () => {
    const current = get().user;
    if (!current || current.has_completed_diagnostic) return;
    set({ user: { ...current, has_completed_diagnostic: true } });
  },

  markLifetimePro: () => {
    const current = get().user;
    if (!current || current.is_lifetime_pro) return;
    set({ user: { ...current, is_lifetime_pro: true } });
  },

  logout: async () => {
    await clearToken();
    const onboarding = useOnboardingStore.getState();
    if (onboarding.guestResultSynced) {
      await onboarding.clearSyncedGuestResult();
    }
    set({
      token: null,
      user: null,
      pendingEmail: null,
      emailSent: false,
      devCode: null,
      error: null,
    });
  },

  clearError: () => set({ error: null }),
}));
