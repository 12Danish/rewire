# rewire. — Defensive Security Audit Report

**Audit Date:** 2026-12-15  
**Scope:** Static source-code, configuration, dependency, and Git-history defensive security review  
**Standards Referenced:** OWASP MASVS (v2), OWASP Mobile Top 10 (2024), OWASP API Security Top 10 (2023), OWASP ASVS (v4.0 applicable controls)  
**Important:** No live services were probed, no secrets were rotated, and **zero actual secret values are printed in this report**.

---

## 1. Threat Model

| Asset | Threat Actor | Primary Risks |
|---|---|---|
| User accounts & JWT sessions | Remote unauthenticated attacker | Account takeover via email-only login (`AUD-001`), OTP brute-force (`AUD-007`), forged JWTs if default secret used (`AUD-008`) |
| Lifetime Pro entitlement (`$29`) | Free user / script kiddie | Forged unsigned webhook (`AUD-002`), cross-user session confirmation (`AUD-009`) |
| Cognitive progression & XP | Tampered mobile client | Arbitrary score spoofing bypassing game validators (`AUD-005`), race-condition double-spend (`AUD-019`) |
| Email sender reputation (`rewire8x@gmail.com`) | Automated bot | `/auth/request-code` spam exhausting 500/day Gmail SMTP quota (`AUD-007`) |
| Browser users clicking checkout return URLs | Phishing / XSS attacker | Reflected `javascript:` XSS & open redirect on `/billing/checkout-return` (`AUD-004`) |
| Production credentials | Accidental commit / bundle leak | `.env` exposure in Git or `EXPO_PUBLIC_*` leakage into mobile JS bundle |

---

## 2. Authentication Review (OWASP API2 / MASVS-AUTH)

### Strengths
- OTP generation uses `secrets.randbelow(900000) + 100000` (`apps/api/app/core/security.py:27`) — cryptographically secure CSPRNG.
- OTPs are stored hashed via HMAC-SHA256 (`hash_magic_code`) and verified with constant-time `hmac.compare_digest` (`security.py:30-40`).
- JWT verification explicitly restricts allowed algorithms via `algorithms=[settings.jwt_algorithm]` (`security.py:71`), preventing `alg: none` or HS/RS confusion attacks.
- Native mobile JWT persistence uses `expo-secure-store` (iOS Keychain / Android Keystore) (`apps/mobile/src/lib/storage.ts:13,23`).
- `dev_code` is no longer returned in `/auth/request-code` responses (`auth.py:89`).

### Confirmed Vulnerabilities
1. **`AUD-001` (Critical) — Verified-Email Authentication Bypass & Account Enumeration (`apps/api/app/routers/auth.py:48-55`):**
   - `POST /auth/request-code` with any already-verified email immediately returns `{ requires_code: false, access_token: "<30-day JWT>", user: {...} }` with zero proof of email ownership.
   - **Remediation:** Always require OTP verification for unauthenticated sign-in requests on `/auth/request-code`. Returning users on an already-signed-in device remain authenticated via their 30-day JWT in `SecureStore`.
2. **`AUD-007` (High) — No Rate Limiting or OTP Lockout (`apps/api/app/routers/auth.py:33-143`):**
   - `/auth/request-code` has no server-side cooldown/rate limit (only a client-side 30s timer in `verify.tsx`), allowing SMTP quota exhaustion and email bombing.
   - `/auth/verify-code` has no failed-attempt counter or IP throttling; a 6-digit code (`900,000` possibilities) can be attacked concurrently over its 10-minute window.
   - **Remediation:** Enforce per-email cooldown (30s) and hourly cap (e.g., 5/hr per email, 20/hr per IP) on `/auth/request-code`, and lock/invalidate each `MagicCode` after 5 failed `/auth/verify-code` guesses.
3. **`AUD-008` (High) — Default `JWT_SECRET_KEY` Without Production Guard (`apps/api/app/core/config.py:19`):**
   - Default `"change-me-in-production-super-secret-key"` is never rejected when `app_env != "development"`.
   - **Remediation:** Fail fast at startup if `app_env != "development"` and `jwt_secret_key` is default or `< 32` characters.
4. **Informational — No Server-Side Token Revocation on Logout:**
   - Logout deletes the JWT locally (`clearToken()`), while the 30-day JWT remains valid until `exp` if previously extracted from the device. Acceptable for MVP; consider token versioning (`user.token_version`) post-release.

---

## 3. Authorisation & Object-Level Access Control (OWASP API1 / API5)

### Strengths
- Every authenticated progress, onboarding, profile, and billing endpoint derives user identity exclusively from `get_current_user` (JWT `sub`), never trusting client-supplied `user_id` parameters.
- All database queries scope strictly by `user_id == current_user.id` — **no IDOR vulnerabilities found** on `/progress/timeline`, `/progress/stats`, `/onboarding/diagnostic`, `/auth/profile`, or `/billing/status`.
- Pro stage gate (`stage_meta["requires_pro"] and not current_user.is_lifetime_pro`) is enforced on the backend in `progress.py:249-253` (HTTP `403`), not solely on the frontend.

### Confirmed Findings
- **`AUD-009` (High) — Cross-User Session Verification Gap in `POST /billing/confirm-session` (`apps/api/app/routers/billing.py:130-163`):** Does not assert that `session.metadata.get("user_id") == str(current_user.id)` (or `payment.user_id == current_user.id`).
- **`AUD-005` (High) — Stage Progression Order Not Enforced on Backend (`apps/api/app/routers/progress.py:233-254`):** Authenticated users can call `POST /progress/stages/2/complete` without having completed or skipped Stage 1.

---

## 4. Stripe & Monetisation Security

| Check | Status | Evidence |
|---|---|---|
| Server-side pricing (cannot tamper price) | **PASS** | `unit_amount: settings.stripe_lifetime_price_cents` (`2900`) hardcoded server-side (`billing.py:95`). |
| Secret Stripe key excluded from mobile bundle | **PASS** | Only exists in `apps/api/.env`; zero `sk_test_`/`sk_live_` references in `apps/mobile/`. |
| Backend authoritative for Pro entitlement | **PASS** | `User.is_lifetime_pro` only mutated in `_mark_session_paid` on backend (`billing.py:64`). |
| Forged checkout-success redirect cannot unlock Pro | **PASS** | `/billing/checkout-return` calls `stripe.checkout.Session.retrieve(session_id)` and checks `payment_status == "paid"` (`billing.py:231-236`). |
| Webhook signature strictly verified | **FAIL (`AUD-002`)** | Omitting `stripe-signature` bypasses signature check (`billing.py:193-206`). |
| Session ownership checked on `/confirm-session` | **FAIL (`AUD-009`)** | Missing `session.metadata["user_id"] == str(current_user.id)` check (`billing.py:144-152`). |
| Checkout return URL safe from XSS / Open Redirect | **FAIL (`AUD-004`)** | Raw `return_url` interpolated into HTML `href` and `<script>` (`billing.py:283,289`). |
| Duplicate webhook / idempotency | **PASS (Acceptable)** | `_mark_session_paid` updates `payment.status = "paid"` and `user.is_lifetime_pro = True` idempotently; `stripe_session_id` is `UNIQUE`. |
| Sync Stripe SDK in async handlers | **WARN (`AUD-009`)** | `Session.create` / `Session.retrieve` block event loop; wrap with `asyncio.to_thread`. |
| Store billing policy (`AUD-027`) | **INFO** | Stripe Checkout is valid for direct sideloaded APK (8x assignment). Future Google Play distribution requires Google Play Billing for digital feature unlocks. |

---

## 5. Reward & Progression Integrity

### Strengths
- `circuit_validator.py` deterministically replays submitted tile rotations from canonical Stage 1 geometry, rejects out-of-bounds/fixed-tile rotations and unsolved boards, and derives stars/score server-side.
- `echo_validator.py` deterministically verifies all 3 rounds against canonical challenge sets, enforcing mismatch termination and deriving accuracy/stars server-side.
- `UserExerciseBest` incremental delta prevents cognitive point farming via Stage 1 replays.
- Partial unique index `ix_stage_attempts_user_idempotency` prevents duplicate XP on retries.

### Gaps
- **`AUD-005` (High):** Because `payload.circuit` and `payload.echo` are optional in `CompleteStagePayload`, omitting them bypasses both validators and trusts raw `payload.score`.
- **`AUD-019` (Medium):** Concurrent duplicate `idempotency_key` submissions can race between `SELECT` and `INSERT`, raising an unhandled `IntegrityError` (500) rather than returning the existing attempt.
- **Note on Timing:** Client-reported `elapsed_ms` is validated within reasonable bounds (`500..3_600_000` / `1000..3_600_000`) and is **not** used to award extra XP/stars—appropriate MVP anti-cheat posture (no elaborate anti-cheat needed).

---

## 6. Secrets, Credentials & Git History Audit

| Check | Result |
|---|---|
| `.gitignore` covers `.env`, `.env.*`, `*.jks`, `*.p8`, `*.p12`, `*.key` | **PASS** (`.gitignore:11-15, 44-46`) |
| Are `.env` files currently tracked by Git? | **PASS** — Only `.env.example` templates are tracked (`git ls-files`). |
| Were real Stripe, Resend, or private keys ever committed in Git history? | **PASS** — Full `git log --all -p` regex scan returned **0 matches** for `sk_live_`, real `sk_test_`, real `whsec_`, `re_`, or PEM private keys. |
| Local untracked `apps/api/.env` present | Present (untracked, ignored). Contains local dev DB URL, `JWT_SECRET_KEY` (len 40), `RESEND_API_KEY` (len 36), `STRIPE_SECRET_KEY` (len 107), `STRIPE_WEBHOOK_SECRET` (len 16 — appears to be placeholder `whsec_replace_me`!), `SMTP_USER` (len 18), `SMTP_PASSWORD` (len 19), and a duplicate `EMAIL_FROM` key. **Values redacted.** |
| Local untracked `apps/mobile/.env` present | Present (untracked, ignored). Contains `EXPO_PUBLIC_API_URL` (len 35 — ephemeral tunnel URL; `AUD-003`). |
| Keystores / service accounts tracked | **PASS** — None tracked. |
| Tracked Windows `:Zone.Identifier` files | **FAIL (`AUD-010`)** — 2 files tracked inside `apps/mobile/assets/images/`. |

> **Operational Reminder:** When deploying to production, generate a fresh 64-byte cryptographic `JWT_SECRET_KEY` and configure a real production `STRIPE_WEBHOOK_SECRET` from the Stripe Dashboard (not `whsec_replace_me`).

---

## 7. Database, Input Validation, Mobile & Deployment Security

- **Database Security (PASS):** 100% parameterized SQLAlchemy 2.0 ORM queries; only one `text("SELECT 1")` health check and one static partial-index `text("idempotency_key IS NOT NULL")`. **Zero SQL injection vectors found.**
- **Input Validation (`AUD-023` — Low):** Pydantic v2 validates types/bounds on most schemas. `DiagnosticSubmitPayload` should use `Literal[...]` enums; `CreateCheckoutPayload.return_url` and `ConfirmSessionPayload.session_id` should add `max_length` limits.
- **Mobile Storage & Dev Controls:**
  - Native JWT uses `expo-secure-store` (good). Web fallback uses `localStorage` (acceptable for demo web preview; vulnerable to XSS only if XSS exists on web host).
  - Non-sensitive guest onboarding/tutorial flags use `AsyncStorage` (appropriate).
  - Dev reset routes (`?reset_intro=1`, `?dev_preview=1`, `AccountSheet` dev box) are strictly gated behind `__DEV__` (good — stripped in production release bundles).
  - **`AUD-017` (Medium):** Production error messages expose internal file paths (`apps/api/.env`) and dev instructions (`Restart FastAPI & the API tunnel`).
  - **`AUD-024` (Low):** `app.json` does not explicitly set Android `allowBackup: false` or `usesCleartextTraffic: false`; `client.ts:302` sends dev `'bypass-tunnel-reminder': 'true'` header on all requests.
- **Backend Deployment (`AUD-008` — High):** Must set `APP_ENV=production`, `DEBUG=false`, HTTPS TLS termination, explicit `CORS_ORIGINS`, strong `JWT_SECRET_KEY`, and disable `/docs` & SQL `echo` in production.

---

## 8. Dependency Vulnerability Report (`npm audit` & Python)

### Mobile (`npm audit --json` — Read-Only Check)
- **Summary:** `0 Critical`, `0 High`, `7 Moderate`, `0 Low`.
- **Advisories:**
  1. `minimatch` (`7.0.0 - 11.0.7`) via `@expo/fingerprint` -> `expo` (`GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4`): ReDoS / escape edge cases in **build/CLI fingerprinting tooling only**. **Does not ship in the Android runtime APK.**
  2. `css-what` (`2.0.0 - 8.0.0`) -> `css-select` -> `react-native-svg` -> `lucide-react-native` (`GHSA-4x64-245j-54h4`, `GHSA-2xp8-p559-r942`, `GHSA-9j36-46c5-8qff`): CSS selector parsing DoS/injection when parsing **untrusted external SVG/CSS**. Rewire renders exclusively static bundled SVG components with zero untrusted SVG XML input — **not exploitable in this app**.
- **Recommendation:** Do **not** run `npm audit fix --force` (would break Expo SDK 58 pinned compatibility). Track upstream Expo SDK patches post-release (`AUD-022`).

### Backend (`apps/api/requirements.txt`)
- Automated CVE scanner (`pip-audit`) was not installed in the environment (see `RELEASE_READINESS.md` for recommended verification command).
- Static manifest review: `fastapi==0.115.6`, `sqlalchemy==2.0.36`, `pydantic==2.10.4`, `stripe==11.4.1`, `httpx==0.28.1` are recent late-2024/2025 releases; `python-jose==3.3.0` is unmaintained upstream and should be migrated to `PyJWT` post-release (`AUD-022`).

---

## 9. Verification Limitations

- No live penetration testing, credential stuffing, or Stripe live-mode testing was performed.
- TLS/HTTPS headers, reverse-proxy `X-Forwarded-*` trust boundaries (note `billing.py:35-41` trusts `x-forwarded-host`—production reverse proxy must strip untrusted client `X-Forwarded-Host` headers!), and host firewall policies must be verified once FastAPI is deployed to its production host.
