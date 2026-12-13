import { create } from 'zustand';

import {
  AuthUser,
  fetchMe,
  requestMagicCode,
  verifyMagicCode,
} from '@/api/client';
import { clearToken, loadToken, saveToken } from '@/lib/storage';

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
      set({ token: saved, user, hydrated: true });
    } catch {
      await clearToken();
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
        set({
          token: res.access_token,
          user: res.user,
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
      set({
        token: res.access_token,
        user: res.user,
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

  markDiagnosticCompleted: () => {
    const current = get().user;
    if (current) {
      set({ user: { ...current, has_completed_diagnostic: true } });
    }
  },

  markLifetimePro: () => {
    const current = get().user;
    if (current) {
      set({ user: { ...current, is_lifetime_pro: true } });
    }
  },

  logout: async () => {
    await clearToken();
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
