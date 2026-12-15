# rewire. — Comprehensive Pre-Release Engineering Audit

**Audit Date:** 2026-12-15  
**Mode:** Read-Only Audit (Zero application code, config, dependency, or database modifications made)  
**Baseline Branch:** `testing-and-optimizations`  
**Baseline Commit:** `38e5d112d03afdae40f71b089463811dbe675b26`  
**Working Tree at Baseline:** Clean (zero uncommitted changes)

---

## 1. Executive Summary

**Executive Verdict: Requires Important Fixes Before Release**

`rewire.` is an impressively crafted mobile cognitive-training application with a distinctive Contemporary Bauhaus Editorial identity, high-craft interactive game engines (`circuit.` and `echo.`), clean TypeScript hygiene (`strict: true`, zero `any`, zero `@ts-ignore`, zero `console.*` statements), and strong separation between pure deterministic game logic and React Native presentation.

However, **it is not yet safe to build and ship the final Android release APK without targeted P0 hardening**. The audit identified **4 Critical** and **6 High** issues—primarily concentrated in four areas:
1. **Authentication & Payment Security:** `POST /auth/request-code` issues a valid 30-day JWT to any unauthenticated caller who supplies an existing verified email (`AUD-001`), `POST /billing/webhook` skips Stripe signature verification whenever the `stripe-signature` header is omitted (`AUD-002`), and `GET /billing/checkout-return` has a reflected XSS / open redirect via `return_url` (`AUD-004`).
2. **Android Standalone APK Build Blockers:** `apps/mobile/.env` points `EXPO_PUBLIC_API_URL` to a temporary dev tunnel, `eas.json` and Android release icons/splash/`versionCode` are not configured, two Windows `:Zone.Identifier` metadata files are tracked inside `assets/images/`, and `lucide-react-native@0.469.0` triggers an `npm ERESOLVE` peer dependency failure against `react@19.3.0` on clean cloud builds (`AUD-003`, `AUD-010`).
3. **Network & Session Resilience:** `apiFetch` has no request timeout, and `authStore.hydrate()` blocks cold start indefinitely and deletes the saved JWT on *any* transient network failure rather than only HTTP `401` (`AUD-006`).
4. **Reward & API Hardening:** Stage 1/2 completion allows omitting move/sequence payloads (`AUD-005`), OTP endpoints lack rate limits/lockouts (`AUD-007`), and default `DEBUG=true` / placeholder `JWT_SECRET_KEY` lack non-development startup guards (`AUD-008`).

All P0 blockers are tightly scoped and fixable in an estimated **3–5 hours** without touching core gameplay mechanics, animation timings, visual design, or database schemas.

---

## 2. Repository Baseline & Verified Tech Stack

| Dimension | Verified Baseline |
|---|---|
| **Git Branch / HEAD** | `testing-and-optimizations` @ `38e5d112d03afdae40f71b089463811dbe675b26` |
| **Working Tree** | Clean at start of audit |
| **Mobile Entry Points** | `apps/mobile/app/_layout.tsx`, `apps/mobile/app/index.tsx` (Expo Router) |
| **Backend Entry Point** | `apps/api/app/main.py` (FastAPI ASGI) |
| **Mobile Stack (Actual)** | Expo `^58.1.3`, React Native `0.88.2`, React `19.3.0`, Expo Router `~58.1.0`, Reanimated `4.7.1`, Worklets `0.13.0`, Gesture Handler `~3.3.0`, SVG `15.16.0`, Zustand `^5.0.3`, `expo-audio ~58.0.12`, `expo-haptics ~58.0.8`, `expo-secure-store ~58.0.4`, `expo-screen-orientation ~58.0.4`, TypeScript `~6.0.3` (`strict: true`) |
| **Backend Stack (Actual)** | FastAPI `0.115.6`, Uvicorn `0.34.0`, SQLAlchemy `2.0.36` (async), `asyncpg 0.30.0`, Alembic `1.14.0`, Pydantic `2.10.4`, `pydantic-settings 2.7.0`, `python-jose 3.3.0`, Stripe `11.4.1`, `httpx 0.28.1`, PostgreSQL `16-alpine` (Docker local port `5433`) |
| **Linting / Formatting Config** | None configured (`package.json` has `typecheck` only; no ESLint/Prettier/Ruff/Mypy config) |
| **EAS / Build Config** | Missing (`apps/mobile/eas.json` and `apps/mobile/.npmrc` do not exist) |
| **Test Suites** | Mobile: 5 pure TS engine/session suites (24 tests). Backend: 3 `unittest` modules (14 pure unit tests + 4 DB-backed integration tests). |

### Documentation vs. Implementation Discrepancies
- `README.md` and `docs/BLUEPRINT.md` describe Reanimated 3, 3 free stages (Stages 1–3) with passage-based MCQ exercises, and Stages 4+ behind the paywall. **Actual implementation:** Expo SDK 58 / Reanimated 4.7.1, 2 free interactive touch games (`circuit.` Stage 1, `echo.` Stage 2), and Stages 3–5 locked behind `$29` Lifetime Pro (with a Confident Noodle 8x demo teaser on Stages 3–5 once unlocked).
- `apps/api/app/routers/billing.py:259` HTML fallback still says `"Stages 4+ and unlimited daily workouts"` instead of Stages 3+.
- `apps/api/app/services/progression.py:51,61` retains `"duration_label": "1 min"` on Stages 1–2 even though the mobile UI removed duration badges.
- Scratch prompt files (`docs/implementation-plans/prompts/circuit-game.md`, `docs/implementation-plans/prompts/initial-scene.md`) sit directly under `docs/` without `.md` extensions or archival separation.

---

## 3. Complete User Journey & Regression-Sensitive Flows

1. **First Launch (`app/index.tsx`):** `RootLayout` hydrates Inter fonts, `authStore`, and `onboardingStore` concurrently -> routes new guests to `AwakeningSequence`.
2. **The Awakening (`src/features/awakening/`):** 4-layer 13-second cinematic (`WordmarkScene` -> `ThoughtScene` + `FloatingDoodles` -> `NoodleScene` 3-pose sprite switcher -> `NeuralScene` anatomical `CorticalBrain` + CTA) with audio/haptic cues, Skip, Mute, and AppState pause.
3. **Guest Stage 1 — `circuit.` (`app/welcome/circuit.tsx`):** Interactive 4x4 rotatable tile puzzle with live mustard electrical flow, inter-tile connector bridges, hint modal, restart, skip, and 1050ms bulb ignition hold.
4. **First Achievement (`app/welcome/spark.tsx`):** `StageCompletionCelebration` with `ConfettiShower`, rising liquid-gold `AnimatedRewardStar`s, and Noodle celebration pose.
5. **Guest Journey Preview (`app/welcome/preview.tsx`):** Full-bleed illustrated Bauhaus world map with Stage 1 completed/skipped, Stage 2 active, and auto-appearing `GuestSaveSheet` after 1.5s.
6. **Passwordless Email Auth (`app/(auth)/email.tsx`, `verify.tsx`):** Email entry -> Gmail SMTP (or Resend fallback) 6-digit OTP -> 6-box verification -> JWT saved in `SecureStore` -> automatic `syncPendingGuestResult` (`POST /progress/sync-guest`).
7. **4-Question Diagnostic & Baseline (`app/(onboarding)/diagnostic.tsx`, `baseline.tsx`):** Captures AI reliance habits and reveals Noodle's starting Clarity Baseline.
8. **Authenticated Journey Map (`app/(main)/home.tsx`):** Persistent 3-element header, chapter banner, full-bleed `JourneyCanvas`, `StagePreviewSheet`, post-Stage-2 paywall banner, and contextual `Return to Stage` pill.
9. **Stage 2 — `echo.` (`app/exercise/[stageId].tsx` -> `EchoGameScreen`):** 3-round multisensory spatial-sequence constellation game (3, 5, 7 nodes) with curved energy arcs, 18-particle dissolution, UI-thread elastic finger trail, pentatonic 3-voice polyphonic audio, and server-side sequence replay validation.
10. **Stats & 6D Cognitive Profile (`app/(main)/stats.tsx`):** `OverviewStatsGrid`, Bayesian-smoothed 6-axis `CognitiveRadarCard` (weekly & baseline comparison), `WeeklyActivityCard`, `StreakStripCard` + `MonthlyCalendarSheet`, `AchievementsSection`, and `AccountSheet` (edit name, Pro upgrade, logout).
11. **Monetisation & Stripe Checkout (`app/paywall.tsx` -> `/billing/*`):** `$29` one-time Lifetime Pro via Stripe Checkout (Test Mode) -> `/billing/checkout-return` deep-link redirect + AppState auto-verify -> unlocks Stages 3–5 -> Confident Noodle 8x teaser screen.
12. **Returning User:** `RootLayout` restores JWT from `SecureStore` -> `GET /auth/me` -> direct entry into `/(main)/home`.

---

## 4. Audit Methodology, Scope & Limitations

- **Reviewed:** 100% of backend Python modules (`apps/api/app/`), Alembic migrations (`0001`, `0002`), backend test suites, all Expo Router screens (`apps/mobile/app/`), Zustand stores, API client, audio/haptics controllers, Awakening cinematic, Journey Map, Circuit & Echo engines/UI, Stats dashboard, `app.json`, `package.json`, `.gitignore`, `docker-compose.yml`, and all bundled assets.
- **Diagnostics Executed (Strictly Read-Only):**
  - TypeScript strict check (`tsc --noEmit`): **0 errors**.
  - Mobile unit tests (`gameSession`, `circuitEngine`, `echoEngine`, `echoHitDetection`, `echoLifecycle`): **24/24 passed**.
  - Pure backend unit tests (`CircuitValidatorUnitTests`, `EchoValidatorUnitTests`, `CognitiveScoringUnitTests`, `StreakAndSnapshotUnitTests`, `AchievementUnitTests`): **14/14 passed** in 0.066s (no DB writes).
  - Asset binary inspection (exact byte sizes, PNG/JPG headers, SHA-256 deduplication, `ffprobe` audio durations/bitrates).
  - Static code hygiene & Git history secret scan (redacted).
  - `npm audit --json` (read-only vulnerability report against npm registry).
- **Limitations:**
  - Runtime Android release APK metrics (FPS, cold-start ms, native heap RSS, compressed APK size) were **not measured** because building an APK and profiling on physical hardware were outside this audit-only scope. All performance findings are labelled as static analysis or raw asset measurements.
  - Database-backed backend integration tests were **not executed** during this audit because they connect to the configured `.env` `DATABASE_URL` rather than an isolated test database (`AUD-018`).
  - Python dependency vulnerability scanning (`pip-audit`), `bandit`, `ruff`, `eslint`, and `expo-doctor` were not installed/run without modifying tooling or invoking network CLI telemetry; exact commands are documented in `RELEASE_READINESS.md`.

---

## 5. Engineering Strengths

1. **Pure, Testable Game Engines:** Both `src/games/circuit/engine/` and `src/games/echo/engine/` are cleanly decoupled from React Native UI and mirrored by authoritative Python validators (`circuit_validator.py`, `echo_validator.py`) with 38 passing unit tests across mobile + backend.
2. **Thoughtful Animation Architecture:** Core gameplay animations (`CircuitBoard` single shared `flowClock`, `EchoBoard` UI-thread `Gesture.Pan()` worklet with segment-to-circle hit detection, `ConfettiShower` single-clock 28 bounded particles, `AnimatedRewardStar` native SVG clip-path) run primarily on the Reanimated UI thread and respect `useReducedMotion()`.
3. **Clean TypeScript & Code Hygiene:** Zero `any`, zero `@ts-ignore`, zero `console.*` logs, zero unresolved `TODO`/`FIXME` comments across all application files; 100% Expo SDK 58 native module alignment.
4. **Anti-Farming Cognitive Progression Engine:** `UserExerciseBest` incremental deltas, `CognitivePointLedger`, Bayesian smoothing prior (`0.45`), and partial unique `(user_id, idempotency_key)` index show genuine backend craftsmanship.
5. **Clean Secret Hygiene in Git History:** Zero real Stripe, Resend, or SMTP credentials have ever been committed to Git history.

---

## 6. Master Findings Registry

> Detailed security deep-dives live in [SECURITY_AUDIT.md](./SECURITY_AUDIT.md); performance & asset breakdowns live in [PERFORMANCE_AUDIT.md](./PERFORMANCE_AUDIT.md); release gating & checklists live in [RELEASE_READINESS.md](./RELEASE_READINESS.md); phased remediation steps live in [RECOMMENDED_FIX_PLAN.md](./RECOMMENDED_FIX_PLAN.md).

### Summary Counts
| Severity | Count | Confirmed / Measured | Probable / Static |
|---|---:|---:|---:|
| **Critical** | 4 | 4 | 0 |
| **High** | 6 | 6 | 0 |
| **Medium** | 10 | 9 | 1 |
| **Low** | 6 | 5 | 1 |
| **Informational** | 3 | 3 | 0 |
| **Total** | **29** | **27** | **2** |

---

### Critical Findings

#### `AUD-001` — Unauthenticated Account Takeover via Verified Email on `/auth/request-code`
- **Category:** Security (Authentication — OWASP API2 / MASVS-AUTH)
- **Severity:** Critical | **Confidence:** High | **Evidence Class:** Confirmed issue (static inspection)
- **Location:** `apps/api/app/routers/auth.py:48-55` (`request_code`)
- **Description & Evidence:** If `user is not None and user.is_verified`, `POST /auth/request-code` skips OTP completely and immediately mints and returns a 30-day JWT `access_token` solely from the submitted email address.
- **Why It Matters / Impact:** Any attacker who knows or guesses a victim's email address (including a paying Lifetime Pro user or an 8x reviewer) can take over their account immediately with one `curl` request, gaining full Lifetime Pro access and ability to edit their profile/progress. Also leaks whether an email is registered (`requires_code: false`).
- **Conditions:** Occurs for every verified user on any new device or HTTP client.
- **Recommended Improvement:** Require a 6-digit magic code on every fresh sign-in via `/auth/request-code` (the existing 30-day JWT in `expo-secure-store` already achieves "magic code only once" on the user's device!). Alternatively, if instant demo login is required for reviewers, gate it strictly behind an explicit `DEMO_INSTANT_LOGIN_EMAILS` allowlist or remove the bypass altogether.
- **Effort:** Small (15–30 min) | **Regression Risk:** Low | **Pre-APK:** **YES (P0)**
- **Verification:** Add backend auth tests verifying verified users still require OTP on new `/auth/request-code` calls and receive a JWT only after `/auth/verify-code`; verify returning device remains logged in via `SecureStore`.

#### `AUD-002` — Unverified Stripe Webhook Forgery Grants Free Lifetime Pro
- **Category:** Security (Monetisation / API Authorisation)
- **Severity:** Critical | **Confidence:** High | **Evidence Class:** Confirmed issue (static inspection)
- **Location:** `apps/api/app/routers/billing.py:185-217` (`stripe_webhook`)
- **Description & Evidence:** Line 193 checks `if settings.stripe_webhook_secret and sig_header:`. If a caller simply **omits the `stripe-signature` header** (or if `STRIPE_WEBHOOK_SECRET` is empty/`whsec_replace_me`), execution falls into `else: event = json.loads(payload_bytes)` and calls `_mark_session_paid(db, session_id, user_uuid)`.
- **Why It Matters / Impact:** Any unauthenticated user on the internet can forge a `checkout.session.completed` JSON payload without a `stripe-signature` header and grant free Lifetime Pro to any account.
- **Conditions:** Exploitable whenever `/billing/webhook` is publicly reachable, **even if `STRIPE_WEBHOOK_SECRET` is properly configured**.
- **Recommended Improvement:** Always require a valid `STRIPE_WEBHOOK_SECRET` (rejecting placeholder values) and a valid `stripe-signature` header; return HTTP `400` if `sig_header` is missing and HTTP `503` if webhook secret is unconfigured. Verify `obj.get("payment_status") == "paid"` before unlocking.
- **Effort:** Small (15 min) | **Regression Risk:** Very low | **Pre-APK:** **YES (P0)**
- **Verification:** Unit tests confirming unsigned webhook requests return `400` and invalid signatures return `400`, while validly signed test payloads unlock entitlement idempotently.

#### `AUD-003` — Ephemeral Dev Tunnel URL, Missing EAS/Android Release Config & Peer Dependency Conflict Breaking Cloud APK Builds
- **Category:** Android Production Readiness
- **Severity:** Critical | **Confidence:** High | **Evidence Class:** Confirmed & Reproduced issue
- **Location:** `apps/mobile/.env`, `apps/mobile/app.json:1-53`, `apps/mobile/package.json:27`, missing `apps/mobile/eas.json`, missing `apps/mobile/.npmrc`
- **Description & Evidence:**
  1. `apps/mobile/.env` contains an ephemeral tunnel URL (`len=35`, populated by `scripts/start-api-tunnel.mjs`). Expo inlines `EXPO_PUBLIC_API_URL` at build time—an APK built from this config breaks permanently once the local tunnel stops.
  2. `apps/mobile/eas.json` does not exist (no `preview`/`production` Android APK profile).
  3. `apps/mobile/app.json` lacks `icon`, `android.adaptiveIcon.foregroundImage`, `splash`, and `android.versionCode`.
  4. `lucide-react-native@0.469.0` declares `peerDependencies: react ^16.5.1 || ^17 || ^18`, causing clean `npm install` to fail with `ERESOLVE` against `react@19.3.0` (reproduced during audit environment setup). Without `.npmrc` (`legacy-peer-deps=true`) or a React-19-compatible `lucide-react-native`, EAS Build fails at the dependency install stage.
- **Why It Matters / Impact:** Final Android APK either fails to build in EAS or installs with default Expo placeholder icon/splash and cannot reach the backend API.
- **Recommended Improvement:** Deploy FastAPI + PostgreSQL to a stable HTTPS host; create `apps/mobile/eas.json` with a production `apk` profile injecting the production `EXPO_PUBLIC_API_URL`; add `apps/mobile/.npmrc` (`legacy-peer-deps=true`) or compatible icon package; configure `icon`, `adaptiveIcon.foregroundImage`, `splash`, and `android.versionCode: 1` in `app.json`.
- **Effort:** Medium (1–2 hours including backend deploy config) | **Regression Risk:** Low | **Pre-APK:** **YES (P0)**
- **Verification:** `npx expo config --type public`, clean `npm ci` / `npm install` dry test, and standalone APK install + launch test.

#### `AUD-004` — Reflected XSS & Open Redirect in `/billing/checkout-return`
- **Category:** Security (Injection / OWASP ASVS V5)
- **Severity:** Critical | **Confidence:** High | **Evidence Class:** Confirmed issue (static inspection)
- **Location:** `apps/api/app/routers/billing.py:220-295` (`checkout_return_page`)
- **Description & Evidence:** When `return_url` does not match `exp://`, `rewire://`, or `http://localhost`, lines 283 and 289 inject raw `return_url` into `<a href="{return_url}">` and `window.location.href = {return_url!r};` inside an `HTMLResponse`.
- **Why It Matters / Impact:** A crafted link such as `/billing/checkout-return?return_url=javascript:alert(1)` executes arbitrary JavaScript in the API origin's browser context, and arbitrary `https://attacker.com` URLs perform an open redirect under the trusted Rewire API domain.
- **Conditions:** Triggered by opening any crafted `/billing/checkout-return` link.
- **Recommended Improvement:** Validate `return_url` against an explicit scheme/host allowlist (`rewire://`, `exp://` in dev, `settings.frontend_url`), fall back to `"rewire://paywall"` on invalid values, HTML-escape (`html.escape`) attributes, and use `json.dumps()` for JS string serialization.
- **Effort:** Small (15 min) | **Regression Risk:** Very low | **Pre-APK:** **YES (P0)**
- **Verification:** Unit tests passing `javascript:alert(1)`, `https://evil.com`, and `rewire://paywall` to `/billing/checkout-return`.

---

### High Findings

#### `AUD-005` — Optional Game Proof Payloads Allow Arbitrary Score Spoofing & Stage-Order Bypass
- **Category:** Security (Reward Integrity & Authorisation)
- **Severity:** High | **Confidence:** High | **Evidence Class:** Confirmed issue
- **Location:** `apps/api/app/routers/progress.py:255-306` (`complete_stage`), `apps/api/app/schemas/progress.py:64-71`
- **Description & Evidence:** `CompleteStagePayload.circuit` and `.echo` are optional. Sending `POST /progress/stages/1/complete` or `/2/complete` with `{"score": 100}` bypasses `validate_and_score_circuit` and `validate_and_score_echo`. Additionally, `complete_stage` does not enforce that Stage `N-1` was completed or skipped before accepting Stage `N`.
- **Impact:** Any authenticated client can award itself 3 stars, full XP, achievements, and high 6D cognitive radar scores without solving Circuit or Echo.
- **Recommended Improvement:** Require `payload.circuit` when `stage_number == 1 and not payload.skipped` and `payload.echo` when `stage_number == 2 and not payload.skipped` (returning HTTP `422` otherwise); reject Stage 2 completion if Stage 1 has neither passed nor been skipped.
- **Effort:** Small (30 min, plus updating `test_cognitive_progression.py` fixtures to include valid Circuit/Echo payloads) | **Regression Risk:** Low | **Pre-APK:** **YES (P1 — or P0 if strict anti-tampering desired)**
- **Verification:** Backend tests confirming raw `{"score": 100}` returns `422` for Stages 1 & 2 while valid Circuit/Echo payloads succeed.

#### `AUD-006` — Missing `apiFetch` Timeout & Unconditional JWT Deletion on Transient Launch Network Errors
- **Category:** Reliability & Startup Performance
- **Severity:** High | **Confidence:** High | **Evidence Class:** Confirmed issue
- **Location:** `apps/mobile/src/api/client.ts:310-320` (`apiFetch`), `apps/mobile/src/store/authStore.ts:68-83` (`hydrate`), `apps/mobile/app/_layout.tsx:37`
- **Description & Evidence:** `apiFetch` calls `fetch()` with no `AbortController` timeout. During app launch, `RootLayout` renders a full-screen spinner until `authStore.hydrate()` resolves. If `fetchMe(saved)` fails for *any* reason (timeout, offline, 502/503), `authStore.ts:80` calls `await clearToken()`, permanently signing the user out.
- **Impact:** Returning users experience 30–60s cold-start hangs on poor mobile networks and get unexpectedly logged out (forced back through auth) whenever the API briefly hiccups or they open the app offline.
- **Recommended Improvement:** Add a `12_000ms` (configurable, e.g., `8_000ms` for `hydrate`) `AbortController` timeout in `apiFetch`. In `authStore.hydrate()`, only call `clearToken()` when `err.status === 401`; on network/5xx errors, preserve the token or show an offline retry screen instead of destroying the session.
- **Effort:** Small (30–45 min) | **Regression Risk:** Low | **Pre-APK:** **YES (P0)**
- **Verification:** Test cold launch with API stopped, with slow network, and with an expired/invalid JWT (`401`).

#### `AUD-007` — Missing Rate Limiting & Per-Code Attempt Lockout on OTP Auth Endpoints
- **Category:** Security (API Abuse / OWASP API4)
- **Severity:** High | **Confidence:** High | **Evidence Class:** Confirmed issue
- **Location:** `apps/api/app/routers/auth.py:33-143` (`request_code`, `verify_code`)
- **Description & Evidence:** Unlimited calls to `POST /auth/request-code` can spam arbitrary email inboxes and exhaust the 500/day Gmail SMTP quota (`rewire8x@gmail.com`), locking out legitimate reviewers. Unlimited calls to `POST /auth/verify-code` allow brute-forcing a 6-digit OTP (`900,000` values) within its 10-minute lifetime.
- **Impact:** Denial of service on email onboarding + brute-force compromise of first-time accounts.
- **Recommended Improvement:** Add lightweight rate limiting (e.g., per-email 30s cooldown matching the UI + max 5 codes/hour per email/IP) and invalidate a `MagicCode` after 5 failed verification attempts (in-memory sliding window or DB `failed_attempts` counter).
- **Effort:** Small–Medium (1 hour) | **Regression Risk:** Low | **Pre-APK:** **YES (P0/P1)**
- **Verification:** Tests confirming 6th rapid `/verify-code` attempt invalidates the code (`429`/`400`) and rapid `/request-code` returns `429`.

#### `AUD-008` — Insecure Production Defaults (`DEBUG=true`, Default `JWT_SECRET_KEY`, Open API Docs)
- **Category:** Security (Deployment Configuration)
- **Severity:** High | **Confidence:** High | **Evidence Class:** Confirmed issue
- **Location:** `apps/api/app/core/config.py:12-20`, `apps/api/app/core/database.py:19`, `apps/api/app/main.py:28-41`
- **Description & Evidence:** `Settings` defaults to `app_env="development"`, `debug=True` (enabling verbose SQL query echoing via `create_async_engine(..., echo=settings.debug)`), and `jwt_secret_key="change-me-in-production-super-secret-key"`. Nothing prevents booting in production with default secrets or `DEBUG=true`, and `/docs` + `/openapi.json` are always enabled. Also note `allow_origins=["*"]` with `allow_credentials=True` in development.
- **Impact:** Deploying with a forgotten env var allows anyone to forge valid JWTs for any user ID and exposes full SQL logs + interactive Swagger docs publicly.
- **Recommended Improvement:** Add a Pydantic validator / startup check raising `RuntimeError` if `app_env != "development"` and `jwt_secret_key` is default or `< 32` chars; disable `docs_url`/`redoc_url` and SQL `echo` when `debug=False`; set `allow_credentials=False` when `allow_origins=["*"]`.
- **Effort:** Small (20 min) | **Regression Risk:** Very low | **Pre-APK:** **YES (P0)**
- **Verification:** Startup unit test verifying production env rejects default `JWT_SECRET_KEY`.

#### `AUD-009` — Missing Ownership Check on `/billing/confirm-session` & Blocking Sync Stripe Calls in Async Handlers
- **Category:** Security & Backend Performance (Monetisation)
- **Severity:** High | **Confidence:** High | **Evidence Class:** Confirmed issue
- **Location:** `apps/api/app/routers/billing.py:32, 44-66, 88, 130-163, 231`
- **Description & Evidence:**
  1. `confirm_checkout_session` retrieves `session = stripe.checkout.Session.retrieve(payload.session_id)` without verifying that `session.metadata.get("user_id") == str(current_user.id)` (or matching `Payment.user_id`). If a session ID was not stored in `payments`, `_mark_session_paid` falls back to `user_id_fallback=current_user.id`—allowing cross-user session replay if a paid session ID leaks.
  2. `stripe.checkout.Session.create()` and `.retrieve()` are synchronous network calls executed directly inside `async def` routes, blocking the uvicorn event loop for 300–1500ms per call, while mutating global `stripe.api_key`.
- **Impact:** Potential cross-account entitlement confusion and event-loop stalls under concurrent checkouts.
- **Recommended Improvement:** Verify `session.metadata.get("user_id") == str(current_user.id)` in `confirm_checkout_session` (returning `403` on mismatch), pass `api_key=settings.stripe_secret_key` per call (or `StripeClient`), and run synchronous Stripe SDK calls via `await asyncio.to_thread(...)`.
- **Effort:** Small (30 min) | **Regression Risk:** Low | **Pre-APK:** **YES (P1)**
- **Verification:** Mocked Stripe unit tests verifying cross-user `session_id` returns `403` and valid same-user `session_id` unlocks Pro.

#### `AUD-010` — Windows `:Zone.Identifier` Metadata Files Tracked in Git Inside Mobile Assets
- **Category:** Android Production Readiness / Repository Hygiene
- **Severity:** High | **Confidence:** High | **Evidence Class:** Confirmed issue (`git ls-files`)
- **Location:** `apps/mobile/assets/images/confident-noodle.png:Zone.Identifier`, `apps/mobile/assets/images/sad-noodle.png:Zone.Identifier`
- **Description & Evidence:** Both NTFS alternate data stream files (89 bytes each) are tracked in Git inside `apps/mobile/assets/images/`.
- **Impact:** Breaks `git clone` / `git checkout` on Windows machines (colons are illegal in NTFS filenames) and risks Android `aapt2` asset packaging failures during release builds.
- **Recommended Improvement:** Remove both files with `git rm` and add `*:Zone.Identifier` to `.gitignore`.
- **Effort:** Trivial (2 min) | **Regression Risk:** Very low | **Pre-APK:** **YES (P0)**
- **Verification:** `git ls-files | grep Zone.Identifier` returns empty.

---

### Medium, Low & Informational Findings (Concise Index)

| ID | Sev | Category | Location | Summary | Pre-APK? |
|---|---|---|---|---|---|
| `AUD-011` | Medium | Perf / Memory | `useIntroAudio.ts:27`, `home.tsx:69`, `soundController.ts` | Preloads all 20 audio players eagerly at startup & map mount; 23 native players stay resident permanently (`dispose()` unused). Scope preloading per feature (`8` intro cues, `3` map cues). | **Yes (P1)** |
| `AUD-012` | Medium | APK Size / Assets | `apps/mobile/assets/images/map-bg.png` (2.18 MB), `confident-noodle.png` (885 KB), `sad-noodle.png` (856 KB) | `map-bg.png` is unused (`0` code imports); two `1254x1254` PNGs are 3x larger than `640x640` Noodle sprites. Removing unused image + resizing saves ~3.5–4.5 MB raw assets. | **Yes (P1)** |
| `AUD-013` | Medium | Backend / DB Perf | `apps/api/app/routers/progress.py:434-557` | `GET /progress/stats` executes writes/commits on every tab focus; missing composite index `(user_id, completed_at)` on `stage_attempts`. | Defer (P2) |
| `AUD-014` | Medium | Reliability | `apps/mobile/app/_layout.tsx`, `app/exercise/[stageId].tsx:91-115` | No React Error Boundary anywhere in mobile app; Circuit submission failure lacks explicit Retry CTA (unlike Echo's offline fallback). | **Yes (P1)** |
| `AUD-015` | Medium | Memory / Lifecycle | `apps/mobile/src/games/circuit/hooks/useCircuitGame.ts:124-130` | `igniteTimer` (`220ms`) is not tracked in a ref or cleared on unmount, firing audio/haptics after rapid exit. | **Yes (P1)** |
| `AUD-016` | Medium | Animation Perf | `JourneyPath.tsx`, `StageNodeButton.tsx`, `NoodleCompanion.tsx`, `CircuitBoard.tsx`, `EchoBoard.tsx` | Infinite `withRepeat(-1)` loops stay active when app is backgrounded or when Path tab is occluded by Stats/Game screens. | Defer (P2) |
| `AUD-017` | Medium | Security / UX | `email.py`, `auth.py`, `billing.py`, `client.ts:318,345` | Production error messages expose internal file paths (`apps/api/.env`), env var names, and local dev instructions (`Restart FastAPI & the API tunnel`). | **Yes (P1)** |
| `AUD-018` | Medium | Testing | `apps/api/tests/*` | Backend integration tests target `.env` `DATABASE_URL` directly instead of an isolated test DB; zero tests cover `/auth/*`, `/billing/*`, or mobile UI flows. | **Yes (P1 — add auth/billing tests)** |
| `AUD-019` | Medium | DB Integrity | `apps/api/app/services/progression.py:537-573, 721` | Concurrent identical `idempotency_key` submissions can raise unhandled `IntegrityError` (500); `user.clarity_points += xp_earned` is non-atomic read-modify-write. | Defer (P2) |
| `AUD-020` | Medium | Rendering Perf | `apps/mobile/app/(main)/home.tsx:188-190`, `ConfettiShower.tsx:140` | `setScrollY` re-renders entire `JourneyMapScreen` every 32ms during scroll only to toggle a boolean button; `ConfettiShower` uses static `Dimensions.get('window')`. | **Yes (P1 — trivial)** |
| `AUD-021` | Low | Code Hygiene | `BauhausHero.tsx`, `authStore.ts:38`, `progression.py:51,61`, empty `src/exercises/` | Unused `BauhausHero` component, leftover `devCode` auth state, stale `"1 min"` strings in backend `STAGE_CATALOG`. | Defer (P2) |
| `AUD-022` | Low | Dependencies | `apps/mobile/package-lock.json`, `apps/api/requirements.txt` | 7 moderate transitive npm advisories (0 high/critical; dev/static SVG only, non-exploitable in Rewire); `python-jose` unmaintained upstream. | Defer (P2/P3) |
| `AUD-023` | Low | Input Validation | `schemas/onboarding.py`, `schemas/billing.py`, `core/email.py:83` | Diagnostic enums not constrained via `Literal`, `ConfirmSessionPayload.session_id` lacks `max_length`, raw emails logged at `INFO`. | Defer (P2) |
| `AUD-024` | Low | Android Hardening | `apps/mobile/app.json`, `apps/mobile/src/api/client.ts:302` | Explicit `allowBackup: false` / `usesCleartextTraffic: false` not set; dev `'bypass-tunnel-reminder': 'true'` header sent on every prod API request. | **Yes (P1 — header)** |
| `AUD-025` | Low | Documentation | `README.md`, `docs/BLUEPRINT.md`, `billing.py:259` | Docs out of sync with actual 2-free-stage interactive game product and SDK 58 / Reanimated 4 stack; stale `"Stages 4+"` HTML fallback copy. | **Yes (P1 — README & copy)** |
| `AUD-026` | Low | Accessibility | `GameHeader.tsx:108`, `StageLabel.tsx`, `GameHUD.tsx` | Icon buttons `38x38` (mitigated by `hitSlop={10}`); no `maxFontSizeMultiplier` caps on tight pill/map labels under Android 2.0x system font scaling. | Defer (P2) |
| `AUD-027` | Info | Store Policy | Monetisation / Distribution | Stripe Checkout is fine for direct APK distribution (8x submission), but Google Play Store listing later requires Google Play Billing for digital unlocks. | Info |
| `AUD-028` | Info | Profiling Scope | Physical Android Release Build | FPS, cold-start ms, RSS memory, and compressed APK size require measurement on a real Android release build (not Expo Go). | Post-build check |
| `AUD-029` | Info | Architecture | `progression.py` (1,078 LoC), `progress.py` (696 LoC) | Cohesive today; do NOT refactor before release. Split into focused services post-submission if features grow. | Defer (P3) |

---

## 7. Engineering Scorecard

### Weighted Engineering Rubric
| Category | Weight | Score | Weighted | Confidence | Highest-Value Improvement | Est. Score After P0+P1 |
|---|---:|---:|---:|---|---|---:|
| Security and privacy | 20% | **52** | 10.40 | High (static) | Fix `AUD-001`, `AUD-002`, `AUD-004`, `AUD-005`, `AUD-007`, `AUD-008`, `AUD-009` | ~84 |
| Architecture and separation of concerns | 15% | **83** | 12.45 | High | Keep intact; minor cleanup of dead files (`AUD-021`) | ~85 |
| Mobile performance and animation efficiency | 15% | **75** | 11.25 | Medium (static) | Scoped audio preload (`AUD-011`), asset cleanup (`AUD-012`), scroll boolean (`AUD-020`) | ~84 |
| Code quality and maintainability | 10% | **84** | 8.40 | High | Remove `:Zone.Identifier`, sanitize prod error copy (`AUD-017`) | ~88 |
| Backend and database engineering | 10% | **72** | 7.20 | High | Wrap sync Stripe calls in `to_thread` (`AUD-009`), harden error/idempotency handling | ~80 |
| Reliability and error handling | 10% | **66** | 6.60 | High | Add `apiFetch` timeout + `401`-only logout (`AUD-006`), root ErrorBoundary + Circuit retry (`AUD-014`) | ~82 |
| Testing and regression coverage | 8% | **62** | 4.96 | High | Add unit tests for `/auth/*`, `/billing/*`, and isolate DB test URL (`AUD-018`) | ~76 |
| Android production readiness | 7% | **48** | 3.36 | High | Add `eas.json`, `.npmrc`, prod API URL, icons/splash/`versionCode`, remove `:Zone.Identifier` (`AUD-003`, `AUD-010`) | ~86 |
| Documentation and repository professionalism | 5% | **72** | 3.60 | High | Sync `README.md` with actual 2-game product & 8x note (`AUD-025`) | ~86 |
| **Overall Weighted Engineering Score** | **100%** | **68 / 100** | **68.22** | **High (static) / Partial (runtime)** | **Complete P0 + P1 (~4–6 hrs)** | **~84 / 100** |

> *Interpretation (60–69): Functional and high-craft product experience, but requires targeted security and release-engineering hardening before standalone APK distribution. Note: Runtime profiling on a physical Android release build is unassessed (`AUD-028`), which caps confidence in the Mobile Performance sub-score to Medium.*

### Independent Supplementary Scores (Not Double-Counted)
- **Security Score:** **52 / 100** — Strong cryptographic primitives (HMAC-SHA256 OTP, HS256 JWT, `SecureStore`, parameterized SQLAlchemy, clean Git history) undercut by 3 critical auth/billing bypasses (`AUD-001`, `AUD-002`, `AUD-004`) and missing rate limits (`AUD-007`).
- **Professionalism Score:** **81 / 100** — Clean strict TypeScript, cohesive Bauhaus design tokens, zero console/TODO clutter, and disciplined game-engine modularity; penalized for tracked `:Zone.Identifier` files and missing release build config.
- **Performance Score:** **75 / 100** — UI-thread Reanimated gameplay and bounded particles are strong; penalized for eager 20-player audio preload, `2.18 MB` unused `map-bg.png`, oversized `1254x1254` PNGs, and `scrollY` state thrashing.
- **Maintainability Score:** **83 / 100** — Clear feature-folder organization (`awakening`, `journey`, `stats`, `games/circuit`, `games/echo`, `games/core`), typed API contracts, and deterministic pure engines.
- **Production-Readiness Score:** **48 / 100** — Currently configured for local Expo Go + ephemeral SSH tunnel rather than standalone Android APK distribution.
- **Product Engineering Score:** **87 / 100** — Exceptional alignment with the 8x assignment: immediate 60-second value, two genuinely fun tactile games, authentic Stripe Test Mode monetisation, and strong scope discipline.
