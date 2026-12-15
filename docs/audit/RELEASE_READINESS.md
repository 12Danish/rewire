# rewire. — Android APK Release Readiness Report

**Audit Date:** 2026-12-15  
**Target Artifact:** Standalone installable Android Release **APK** (direct distribution for 8x engineering assignment; distinct from Google Play `.aab`)  
**Current Production-Readiness Score:** **48 / 100**  
**Projected Score After P0 + P1:** **~86 / 100**

---

## 1. Release Blockers (P0 — Must Resolve Before Building Final APK)

| ID | Blocker | Why It Blocks the APK | Est. Effort |
|---|---|---|---|
| `AUD-003` | **Ephemeral Dev Tunnel URL + Missing `eas.json`, `.npmrc`, App Icon, Splash, `versionCode`** | APK built today bakes in a temporary `*.lhr.life` tunnel URL (breaks permanently when laptop sleeps), lacks `eas.json` APK build profile, fails `npm install` on EAS due to `lucide-react-native` vs React 19 `ERESOLVE`, and ships without a proper Rewire icon/splash/`versionCode`. | 1.5–2 hrs |
| `AUD-001` | **Verified-Email Auth Bypass on `/auth/request-code`** | Anyone submitting a verified user's email receives a valid 30-day JWT without verifying email ownership. | 20 min |
| `AUD-002` | **Unverified Stripe Webhook Forgery** | Omitting `stripe-signature` lets any unauthenticated caller grant free Lifetime Pro to any account. | 15 min |
| `AUD-004` | **Reflected XSS & Open Redirect on `/billing/checkout-return`** | Untrusted `return_url` is interpolated directly into HTML `href` and `<script>` redirect. | 15 min |
| `AUD-006` | **Unbounded `apiFetch` Timeout & Unconditional JWT Deletion on Launch Errors** | Offline/slow launch hangs indefinitely on spinner and wipes returning users' saved JWT on any transient network error. | 30–45 min |
| `AUD-007` | **No Rate Limiting or Failed-Attempt Lockout on OTP Endpoints** | Exposes `rewire8x@gmail.com` 500/day Gmail quota to exhaustion and allows 6-digit OTP brute-forcing. | 45–60 min |
| `AUD-008` | **Default `JWT_SECRET_KEY` & `DEBUG=true` Without Prod Guard** | Deploying backend without overriding defaults exposes SQL logs, Swagger docs, and trivially forgeable JWTs. | 20 min |
| `AUD-010` | **Tracked Windows `:Zone.Identifier` Files in `assets/images/`** | Colon filenames break Windows `git clone` and risk Android `aapt2` resource build failures. | 2 min |

---

## 2. Recommended Pre-Release Improvements (P1 — High Value, Low Risk)

| ID | Improvement | Expected Benefit | Risk | Effort |
|---|---|---|---|---|
| `AUD-005` | Require `circuit`/`echo` payload on Stages 1 & 2 (`422` if omitted) + enforce Stage 1 before Stage 2 | Closes trivial score-spoofing gap | Low | 30 min |
| `AUD-009` | Verify `session.metadata.user_id == current_user.id` on `/confirm-session` + wrap sync Stripe calls in `asyncio.to_thread` | Prevents cross-user session confirmation & event-loop blocking | Low | 30 min |
| `AUD-011` | Scope `SoundController` preloading to 9 intro cues / 3 map cues | Cuts cold-start native `AudioPlayer` creation by 55% | Very low | 15 min |
| `AUD-012` | Delete unused `map-bg.png` (2.18 MB) & resize `confident-noodle.png` / `sad-noodle.png` to `640x640` | Reclaims ~3.5–4.0 MB raw asset weight cleanly | Very low | 20 min |
| `AUD-014` | Add root React `ErrorBoundary` + explicit Retry action on Circuit save error | Prevents white-screen crash & stuck solved board on flaky network | Low | 30 min |
| `AUD-015` | Store and clear `igniteTimer` on unmount in `useCircuitGame.ts` | Eliminates stray sound/haptic after quick exit | Very low | 5 min |
| `AUD-017` | Sanitize user-facing API/mobile errors (remove `apps/api/.env` & `Restart FastAPI` copy) | Professional production UX, zero internal detail leakage | Very low | 20 min |
| `AUD-018` | Add mocked unit tests for `/auth/*` & `/billing/*` + support `TEST_DATABASE_URL` | Covers highest-risk auth/payment paths safely | Very low | 45 min |
| `AUD-020` | Replace `scrollY` state with ref + boolean state in `home.tsx`; `useWindowDimensions` in `ConfettiShower` | Eliminates 30Hz scroll re-renders on Journey Map | Very low | 15 min |
| `AUD-024` | Only send `'bypass-tunnel-reminder'` header in `__DEV__` | Cleaner prod requests & avoids unnecessary CORS preflight | Very low | 5 min |
| `AUD-025` | Update `README.md` (actual stack, 2 free games + Lifetime Pro, 8x submission note) & fix `"Stages 4+"` copy in `billing.py:259` | Strong evaluator first impression | Very low | 20 min |

---

## 3. Improvements to Defer (P2 / P3 — Do NOT Touch Before APK)

- **P2 (Post-Submission):** Pause background/unfocused `withRepeat` loops (`AUD-016`), refactor `GET /progress/stats` to pure read-only + composite `(user_id, completed_at)` index (`AUD-013`), atomic SQL XP increment & concurrent `IntegrityError` handling (`AUD-019`), remove `BauhausHero.tsx` / `devCode` dead code (`AUD-021`), strict `Literal` diagnostic schemas (`AUD-023`), Android `allowBackup: false` / `usesCleartextTraffic: false` config plugin (`AUD-024`), `maxFontSizeMultiplier` caps (`AUD-026`).
- **P3 (Long-Term):** Migrate `python-jose` -> `PyJWT` (`AUD-022`), split `progression.py` / `progress.py` (`AUD-029`), Google Play Billing integration if publishing to Google Play Store (`AUD-027`).

---

## 4. Android & Expo Standalone Configuration Review (`apps/mobile/app.json`)

| Config Field | Current State | Required for Release APK |
|---|---|---|
| `name` / `slug` | `"rewire."` / `"rewire"` | OK |
| `version` | `"0.1.0"` | OK (or `"1.0.0"` for submission) |
| `orientation` | `"portrait"` + `expo-screen-orientation` `PORTRAIT_UP` | Verified |
| `scheme` | `"rewire"` (matches Stripe `rewire://paywall` return) | Verified |
| `newArchEnabled` | `true` (Hermes default in Expo SDK 58) | Verified |
| `android.package` | `"com.rewire.app"` | OK (confirm unique package ID) |
| `android.versionCode` | **Missing** | Add `"versionCode": 1` |
| `icon` | **Missing** | Add 1024x1024 PNG icon (e.g., branded `rewire.` or Noodle icon) |
| `android.adaptiveIcon.foregroundImage` | **Missing** (`backgroundColor: "#F5F0E6"` only) | Add 1024x1024 padded foreground PNG |
| `splash` | **Missing** | Configure `#F5F0E6` Warm Cream splash (`expo-splash-screen`) so cold start matches Scene A seamlessly |
| `eas.json` | **Missing** | Create with `preview`/`production` profile: `"android": { "buildType": "apk" }` + production `EXPO_PUBLIC_API_URL` |
| `.npmrc` | **Missing** | Add `legacy-peer-deps=true` (resolves `lucide-react-native@0.469.0` vs `react@19.3.0` on EAS Build) |
| Production Backend Host | Local Docker + ephemeral SSH tunnel | Deploy FastAPI + Managed Postgres (e.g., Railway / Render / Fly.io) over HTTPS before building APK |

> **APK vs. AAB Distinction:** For direct sideloading by 8x reviewers, build an **APK** (`"buildType": "apk"` in `eas.json`). Do **not** enable aggressive R8/ProGuard shrinking without testing a full release APK end-to-end first (Reanimated/Worklets/SVG native reflection can require keep-rules). Hermes is already enabled by default in Expo SDK 58 and provides production JS bytecode compilation and minification automatically.

---

## 5. Final APK Release Checklist

### Code Quality
- [x] **Verified:** TypeScript `tsc --noEmit` (0 errors)
- [ ] **Not yet verified:** ESLint / Ruff formatting checks (not configured in repo)
- [x] **Verified:** Mobile game engine unit tests (24/24 passed)
- [x] **Verified:** Backend pure unit tests (14/14 passed)
- [ ] **Not yet verified:** Backend DB integration tests on isolated test DB (`AUD-018`)
- [ ] **Failed:** Unresolved P0 release blockers (`AUD-001`–`AUD-004`, `AUD-006`–`AUD-008`, `AUD-010`)

### Security
- [x] **Verified:** Zero real secrets committed in Git history
- [ ] **Failed:** Auth bypass on `/auth/request-code` (`AUD-001`) & missing OTP rate limits (`AUD-007`)
- [ ] **Failed:** Unsigned Stripe webhook bypass (`AUD-002`) & XSS on `/billing/checkout-return` (`AUD-004`)
- [ ] **Failed:** Production backend secret guards & `DEBUG=false` (`AUD-008`)
- [ ] **Failed:** Score spoofing bypass when game proof omitted (`AUD-005`)

### Mobile Functionality (Code Audited; Standalone APK Runtime Pending)
- [ ] **Not yet verified (on release APK):** First launch & Awakening cinematic (audio sync, Skip, Mute)
- [ ] **Not yet verified (on release APK):** Guest Stage 1 `circuit.` -> Celebration -> Preview -> Auto-Save Sheet
- [ ] **Not yet verified (on release APK):** Real Gmail OTP email delivery & 6-box verification
- [ ] **Not yet verified (on release APK):** Diagnostic -> Baseline -> Journey Map -> Stage 2 `echo.`
- [ ] **Not yet verified (on release APK):** Stripe Test Mode Checkout -> Deep-link return (`rewire://paywall`) -> Stages 3–5 8x Confident Noodle teaser
- [ ] **Not yet verified (on release APK):** Portrait lock held when physically rotating phone & tablet

### Android Release Configuration
- [x] **Verified:** Package ID (`com.rewire.app`), scheme (`rewire`), portrait lock, SDK 58 dependency alignment
- [ ] **Failed:** `android.versionCode`, `icon`, `adaptiveIcon.foregroundImage`, `splash`, `eas.json`, `.npmrc` (`AUD-003`)
- [ ] **Failed:** Tracked `:Zone.Identifier` files removed (`AUD-010`)
- [ ] **Failed:** Production HTTPS `EXPO_PUBLIC_API_URL` configured (`AUD-003`)

### Standalone Device Testing (Execute ONLY After Final APK Build Is Approved)
- [ ] **Not yet verified:** Fresh install on physical Android phone (no Metro / no Expo Go)
- [ ] **Not yet verified:** First-time guest journey end-to-end (< 60s to Stage 1 value)
- [ ] **Not yet verified:** Returning-user cold launch & app restart persistence
- [ ] **Not yet verified:** Airplane mode / network interruption during launch, Circuit, and Echo
- [ ] **Not yet verified:** App backgrounding mid-Awakening, mid-Circuit, and mid-Echo observation/recall
- [ ] **Not yet verified:** Android hardware Back button across all screens and modals
- [ ] **Not yet verified:** Stripe Checkout Test Card (`4242...`) return & Lifetime Pro restoration after force-close

---

## 6. Recommended Optional Diagnostic Commands (For Later Approval)

These tools were not installed/invoked during this read-only audit and can be run once approved:
- `npx expo-doctor` (Expo configuration & dependency diagnostics)
- `pip-audit -r apps/api/requirements.txt` (Python CVE audit)
- `bandit -r apps/api/app` (Python SAST static security scanner)
- `TEST_DATABASE_URL=... python -m unittest discover -s tests` (full isolated DB integration suite)

---

## 7. Outstanding Decisions Requiring Your Approval

1. **Auth UX for `AUD-001`:** Confirm that returning sign-in on a *new* device (or after explicit logout) should require a fresh 6-digit email code (while keeping the existing 30-day `SecureStore` JWT so a signed-in device stays logged in with zero friction).
2. **Backend Hosting Target (`AUD-003`):** Which production host do you want FastAPI + PostgreSQL deployed to before cutting the final APK (e.g., Railway, Render, or Fly.io)?
3. **App Icon Artwork (`AUD-003`):** Should the Android launcher icon use Noodle (`noodle.jpg` / `noodle-idle.png`) on `#F5F0E6` Warm Cream, or a typographic `r.` / `rewire.` Bauhaus mark?
4. **Scope of Pre-Release Fixes:** Which fix groups from [RECOMMENDED_FIX_PLAN.md](./RECOMMENDED_FIX_PLAN.md) do you approve to implement?
