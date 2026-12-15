# rewire. — Recommended Pre-Release Fix Plan (Proposal Only)

**Status:** **NOT IMPLEMENTED — Awaiting Explicit Approval**  
**Goal:** Resolve every P0 release blocker and the safest high-value P1 improvements with **minimal regression risk**, zero changes to gameplay feel, visual design, animation timings, or database schemas.

---

## Regression Prevention Workflow (Once Approved)

1. Confirm clean working tree on baseline commit (`38e5d11`).
2. Create an isolated branch: `git checkout -b fix/pre-release-hardening`.
3. Implement **one approval group per atomic commit** so any single change can be reverted cleanly (`git revert <sha>`).
4. After each group, run `tsc --noEmit`, 24 mobile unit tests, and backend unit tests.
5. Preserve all regression-sensitive systems untouched: Awakening timings, Noodle poses, Circuit/Echo game engines, audio sync, confetti, star fills, Journey Map geometry, and DB schema.

---

## Approval Group 1 — P0 Backend Security Hardening (~1.5 hrs)

Addresses **`AUD-001`**, **`AUD-002`**, **`AUD-004`**, **`AUD-007`**, **`AUD-008`**.

| Finding ID | Exact Files | Proposed Change | Effort | Regression Risk | Verification |
|---|---|---|---|---|---|
| `AUD-001` | `apps/api/app/routers/auth.py` | Remove unauthenticated verified-email JWT shortcut in `request_code`; always issue & email 6-digit OTP on fresh sign-in (returning devices stay logged in via 30-day `SecureStore` JWT). | 20m | **Low** | Verify existing device stays logged in; new device/logout requires OTP; add unit test. |
| `AUD-002` | `apps/api/app/routers/billing.py` | Require valid `STRIPE_WEBHOOK_SECRET` (reject empty/placeholder) and valid `stripe-signature` header in `stripe_webhook`; return `400` on missing/invalid signature; require `payment_status == "paid"`. | 15m | **Very low** | Mocked webhook test: unsigned -> `400`, invalid sig -> `400`, signed `paid` -> unlocks Pro. |
| `AUD-004` | `apps/api/app/routers/billing.py` | Allowlist `return_url` schemes (`rewire://`, `exp://` in dev, `settings.frontend_url`), default invalid URLs to `rewire://paywall`, HTML-escape attributes, and `json.dumps` JS redirect string. Update fallback copy from `"Stages 4+"` -> `"Stages 3+"` (`AUD-025`). | 15m | **Very low** | Test `javascript:alert(1)` & `https://evil.com` -> safely sanitized to `rewire://paywall`. |
| `AUD-007` | `apps/api/app/routers/auth.py` (+ small in-memory limiter helper `apps/api/app/core/rate_limit.py`) | Enforce 30s per-email cooldown & hourly cap on `/auth/request-code`, and lock/expire OTP after 5 failed guesses on `/auth/verify-code` (no DB migration required). | 45m | **Low** | Unit tests verifying 6th invalid guess locks code and rapid resend returns `429`. |
| `AUD-008` | `apps/api/app/core/config.py`, `apps/api/app/main.py` | Reject default/weak `JWT_SECRET_KEY` when `app_env != "development"`; disable `/docs` & `/redoc` when `not debug`; set `allow_credentials=False` when wildcard CORS is active. | 20m | **Very low** | Unit test booting `Settings(app_env="production")` with default secret raises error. |

**Rollback:** `git revert <group-1-commit>` (no DB schema changes).

---

## Approval Group 2 — P0 Mobile Network Resilience & Repo/Build Hygiene (~1 hr)

Addresses **`AUD-006`**, **`AUD-010`**, **`AUD-014`**, **`AUD-015`**, **`AUD-017`**, **`AUD-024`**.

| Finding ID | Exact Files | Proposed Change | Effort | Regression Risk | Verification |
|---|---|---|---|---|---|
| `AUD-006` | `apps/mobile/src/api/client.ts`, `apps/mobile/src/store/authStore.ts` | Add `12_000ms` `AbortController` timeout in `apiFetch` (`8_000ms` for `fetchMe`); in `authStore.hydrate()`, only call `clearToken()` on HTTP `401` so transient network errors never wipe saved sessions. | 30m | **Low** | Test cold launch with API down (does not hang >8s; keeps token) & with invalid JWT (`401` clears token). |
| `AUD-010` | `apps/mobile/assets/images/*:Zone.Identifier`, `.gitignore` | `git rm` both `:Zone.Identifier` files and add `*:Zone.Identifier` to `.gitignore`. | 2m | **Very low** | `git ls-files | grep Zone.Identifier` empty. |
| `AUD-014` | `apps/mobile/app/_layout.tsx`, `apps/mobile/app/exercise/[stageId].tsx` | Wrap root navigator in a clean Bauhaus React `ErrorBoundary` with "Reload" fallback; add a "Retry save" CTA on Circuit completion submission errors. | 30m | **Very low** | Confirm normal render unaffected; simulate save failure on Circuit. |
| `AUD-015` | `apps/mobile/src/games/circuit/hooks/useCircuitGame.ts` | Store `igniteTimer` in `igniteTimerRef` and clear it in unmount & restart cleanup. | 5m | **Very low** | Unit tests + manual solve-and-immediate-exit check. |
| `AUD-017`, `AUD-024` | `apps/mobile/src/api/client.ts`, `apps/api/app/core/email.py`, `apps/api/app/routers/auth.py`, `apps/api/app/routers/billing.py` | Replace dev-only error hints (`apps/api/.env`, `Restart FastAPI & the API tunnel`) with clean user-facing errors when not in dev; send `'bypass-tunnel-reminder'` header only in `__DEV__`. | 20m | **Very low** | Verify clean error copy on simulated 502/503. |

**Rollback:** `git revert <group-2-commit>`.

---

## Approval Group 3 — P1 Reward & Billing Hardening + Auth/Billing Tests (~1.5 hrs)

Addresses **`AUD-005`**, **`AUD-009`**, **`AUD-018`**.

| Finding ID | Exact Files | Proposed Change | Effort | Regression Risk | Verification |
|---|---|---|---|---|---|
| `AUD-005` | `apps/api/app/routers/progress.py`, `apps/api/tests/test_cognitive_progression.py` | Require `payload.circuit` for Stage 1 and `payload.echo` for Stage 2 when `not payload.skipped` (`422` otherwise); enforce Stage 1 completed/skipped before Stage 2; update legacy test fixture to pass valid payloads. | 30m | **Low** | Existing + new unit tests pass; live Circuit & Echo submissions verified. |
| `AUD-009` | `apps/api/app/routers/billing.py` | Assert `session.metadata.get("user_id") == str(current_user.id)` in `confirm_checkout_session` (`403` on mismatch); wrap synchronous Stripe SDK calls in `await asyncio.to_thread(...)` with explicit `api_key`. | 30m | **Low** | Mocked Stripe unit tests + Test Mode checkout end-to-end check. |
| `AUD-018` | `apps/api/tests/test_auth_and_billing.py` (new), `apps/api/app/core/database.py` (or test helper) | Add comprehensive unit tests for `/auth/*` and `/billing/*` (mocking SMTP & Stripe, zero live calls) and guard DB integration tests behind `TEST_DATABASE_URL` opt-in. | 45m | **Very low** | Full unit suite passes offline in < 1s. |

**Rollback:** `git revert <group-3-commit>`.

---

## Approval Group 4 — P1 Safe Performance & APK Size Quick Wins (~45 min)

Addresses **`AUD-011`**, **`AUD-012`**, **`AUD-020`**.

| Finding ID | Exact Files | Proposed Change | Effort | Regression Risk | Verification |
|---|---|---|---|---|---|
| `AUD-011` | `apps/mobile/src/features/awakening/hooks/useIntroAudio.ts`, `apps/mobile/app/(main)/home.tsx` | Replace `soundController.preloadAll()` with `preloadCues(INTRO_CUES)` (9 cues) in Awakening and `preloadCues(['button_tap', 'exercise_complete', 'cta_arrive'])` in `home.tsx`. | 15m | **Very low** | Play Awakening, Circuit, and Echo end-to-end confirming every sound fires with zero latency regression. |
| `AUD-012` | `apps/mobile/assets/images/map-bg.png`, `confident-noodle.png`, `sad-noodle.png` | Delete unused `map-bg.png` (`2.18 MB`); resize `confident-noodle.png` and `sad-noodle.png` from `1254x1254` to `640x640` PNG (~3.5+ MB raw reduction). | 20m | **Very low** | Visual check of Journey Map, 0-star Celebration, and Stage 3+ 8x Teaser. |
| `AUD-020` | `apps/mobile/app/(main)/home.tsx`, `apps/mobile/src/games/shared/components/ConfettiShower.tsx` | Track `scrollY` in ref and only update boolean `showReturnButton` on threshold crossing; switch `ConfettiShower` to `useWindowDimensions()`. | 15m | **Very low** | Scroll Journey Map up/down verifying `Return to Stage` pill toggles smoothly; verify confetti on celebration. |

**Rollback:** `git revert <group-4-commit>`.

---

## Approval Group 5 — P0 Android Release Packaging & Submission Docs (~1–1.5 hrs)

Addresses **`AUD-003`**, **`AUD-025`**.

| Finding ID | Exact Files | Proposed Change | Effort | Regression Risk | Verification |
|---|---|---|---|---|---|
| `AUD-003` | `apps/mobile/app.json`, `apps/mobile/eas.json` (new), `apps/mobile/.npmrc` (new) | Add `legacy-peer-deps=true` in `.npmrc`; create `eas.json` with `preview`/`production` Android `apk` profiles wired to your deployed HTTPS `EXPO_PUBLIC_API_URL`; add `icon`, `adaptiveIcon.foregroundImage`, `splash` (`#F5F0E6`), and `android.versionCode: 1` in `app.json`. | 45m | **Low** | `npx expo config --type public`, clean `npm install` check, and standalone APK build & device QA. |
| `AUD-025` | `README.md` | Refresh `README.md` with accurate architecture, 2-game + Lifetime Pro flow, setup instructions, and the 8x assignment submission note (Idea, User Journey, Monetisation, First 100 Paying Users). | 25m | **Very low** | Manual review of `README.md`. |

**Rollback:** `git revert <group-5-commit>`.

---

## Recommended Implementation Order

**Group 1 (P0 Security) -> Group 2 (P0 Resilience & Hygiene) -> Group 3 (P1 Reward/Billing/Tests) -> Group 4 (P1 Performance & Asset Size) -> Group 5 (P0 Release Packaging & Docs) -> Deploy Backend -> Build & Test Final APK.**

**Total Estimated Effort (P0 Only — Groups 1, 2, 5):** ~3.5–4 hours  
**Total Estimated Effort (Full P0 + P1 — Groups 1–5):** ~5.5–6.5 hours
