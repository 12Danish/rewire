# rewire. — The Awakening: Cinematic Onboarding & Guest-First Cognitive Experience
## Master Phased Implementation Plan

> **Document Status:** Awaiting Review & Approval (No feature code, dependency installs, asset mutations, or schema changes have been executed).  
> **Single Source of Truth:** Track all decisions, phase approvals, verification outputs, and completion status in **Section K** of this document.

---

## A. Executive Summary

### 1. What Is Being Built
We are redesigning the first-launch experience of **rewire.** from a static, authentication-first 3-card intro into **The Awakening** — an automatic ~11-second indie-game-calibre cinematic sequence choreographed with **React Native Reanimated 4**, **React Native SVG**, **4 transparent vintage rubber-hose Noodle poses**, and **10 locally bundled sound effects**, transitioning directly into **Signal**, a fast, tactile guest-playable Stroop inhibitory-control cognitive game.

### 2. Why the First-Time User Journey Is Changing
Currently (`apps/mobile/app/index.tsx`), a brand-new user must tap through three static cards, enter an email, retrieve and enter a 6-digit magic code (`/(auth)/verify`), and answer a 4-question self-report questionnaire (`/(onboarding)/diagnostic`) before ever experiencing a single cognitive challenge. That creates ~90–120 seconds of form friction before the moment of value.

By flipping to a **guest-first, value-first architecture**:
1. **0–11s (The Awakening):** The user opens **rewire.**, watches the wordmark sweep away like ink, sees wandering intellectual doodles, meets **Noodle** (*"AI had its turn. Now it's yours."*), and watches a dormant neural graph ignite in Noodle pink before the **"Start thinking →"** CTA springs into place.
2. **11–35s (Signal — First Cognitive Game):** One tap drops the user straight into 7 crisp rounds of **Signal** (*"Tap the ink colour, not the word"*) — experiencing genuine mental resistance against automatic autopilot responses with zero signup wall.
3. **35–50s (First Achievement — "Your first spark"):** Celebrating Noodle bounces in with `exercise_complete.mp3`, grounded accuracy & XP metrics, and visual activation of the **Focus & Signal** cognitive pillar.
4. **50–60s (Winding Journey Map Preview → Save Progress):** The user sees their completed first node on the Bauhaus winding road alongside upcoming stages, creating real endowed progress right before inviting them into our existing passwordless email + first-time magic code flow to save their progress.

### 3. Alignment with 8x Judging Criteria
- **Criterion 1 — Clear, polished UX & value in < 60 seconds without instructions:** An 8x evaluator opening the Expo Go link or Web build experiences the core thesis (*resisting cognitive autopilot*) within **15 seconds** and completes a full workout + sees their mapped progression within **60 seconds**.
- **Criterion 2 — Clear path to money:** Preserves 100% of our working PostgreSQL progression, winding journey map, stats/streak calendar, and **\$29 Lifetime Pro Stripe Checkout (Test Mode)** paywall after Stage 3 — while increasing top-of-funnel conversion into Stage 1 from ~40% (post-auth/quiz wall) to ~95%+ (instant guest play).

### 4. Scope Boundaries
- **In Scope:** The 11-second Awakening cinematic (Scenes A–D), sprite & audio preparation, `expo-audio` + `expo-haptics` + `AsyncStorage` foundation, guest-playable **Signal** game (plus colour-blind accessible symbol/shape interference mode), First Achievement screen, Guest Journey Map Preview, idempotent post-auth guest result sync, versioned first-launch routing state machine, and developer-only Loom walkthrough reset.
- **Preserved Untouched:** Existing FastAPI + PostgreSQL 5-table architecture, Resend passwordless magic-code auth, Stripe Test Mode Checkout & webhook/302 return flow, \$29 Lifetime Pro paywall (`app/paywall.tsx`), Stats & Check-In Streak Calendar (`app/(main)/stats.tsx`), and Stages 2–5 interactive exercises.

---

## B. Current Repository Audit

All findings below were verified directly against `/home/danish/rewire` on **2026-12-14**.

### 1. Git Branch & Working Tree Status (Verified)
- **Active branch:** `exercises` at commit `a68f0e5` (`[origin/exercises]`, *"feat(mobile): build interactive cognitive exercises for Stages 1-5 with Noodle feedback"*).
- **Other local branches:**
  - `main` (`cad6f02` — contains Phases 1–4 merged)
  - `paywall` (`969b90b` — 1 dev tunnel regex commit ahead of `main`, already incorporated in `exercises`)
  - `timeline` (`8ce536d`), `auth` (`5b86df4`), `phase1-initial-setup` (`21605a6`)
- **Uncommitted / Untracked Files Present (16 files — MUST BE PRESERVED):**
  - `docs/implementation-plans/prompts/initial-scene.md`
  - `apps/mobile/assets/images/noodle-idle-transaprent.png`
  - `apps/mobile/assets/images/noodle-idle-transaprent.png:Zone.Identifier` *(WSL zone metadata artifact)*
  - `apps/mobile/assets/images/noodle_crouch.png`
  - `apps/mobile/assets/images/noodle_jump.png`
  - `apps/mobile/assets/images/noodle_celebrate.png`
  - `apps/mobile/assets/sounds/` (10 `.mp3` files listed in Section C)
- **Modified tracked files:** None (`working tree clean` aside from untracked assets).

### 2. Mobile Application Stack & Installed Versions (Verified)
From `apps/mobile/package.json`, `apps/mobile/app.json`, `apps/mobile/tsconfig.json`, and `apps/mobile/node_modules/expo/bundledNativeModules.json`:
- **Expo SDK:** `expo@^58.1.3` (`newArchEnabled: true`, scheme: `"rewire"`, portrait, light UI)
- **React / React Native:** `react@19.3.0`, `react-dom@19.3.0`, `react-native@0.88.2`, `react-native-web@^0.21.4`
- **Routing:** `expo-router@~58.1.0` (typed routes enabled; path alias `@/*` → `./src/*`)
- **Animation & Vector Graphics:** `react-native-reanimated@4.7.1` (`react-native-worklets@0.13.0` auto-configured by `babel-preset-expo`), `react-native-gesture-handler@~3.3.0`, `react-native-svg@15.16.0`
- **Icons & Fonts:** `lucide-react-native@^0.469.0`, `@expo-google-fonts/inter@^0.2.3` (`Inter_400Regular`, `500Medium`, `600SemiBold`, `700Bold`)
- **State & Storage:** `zustand@^5.0.3`, `expo-secure-store@~58.0.4` (currently used exclusively for `rewire_access_token` in `src/lib/storage.ts`)
- **Browser / Assets:** `expo-web-browser@~58.1.0`, `expo-asset@~58.0.21`, `expo-linking@~58.0.17`
- **TypeScript:** `typescript@~6.0.3` (`npm --prefix apps/mobile run typecheck` runs `tsc --noEmit`)
- **Not Yet Installed (Required for Awakening & Signal):**
  - `expo-audio` (SDK 58 bundled version: `~58.0.12`; note `expo-av` is removed in SDK 58)
  - `expo-haptics` (SDK 58 bundled version: `~58.0.8`)
  - `@react-native-async-storage/async-storage` (SDK 58 bundled version: `2.2.0`)
  - *Expo Go Compatibility:* All three are listed in `bundledNativeModules.json` for SDK 58 — **no custom development build is required**; everything continues to run in standard **Expo Go (SDK 58)** and **Expo Web**.

### 3. Existing Mobile Routes, Stores & Components (Verified)
- **Root Layout (`apps/mobile/app/_layout.tsx`):** Loads Inter fonts and calls `useAuthStore.hydrate()` before mounting `<Stack screenOptions={{ headerShown: false }} />`. Currently has no `expo-splash-screen` hold or first-launch persistence hydration.
- **Current Entry & Auth Guards:**
  - `app/index.tsx`: Static 3-step `beat` state (`0 | 1 | 2`). If `user` exists, redirects to `/(main)/home` (if `user.has_completed_diagnostic`) or `/(onboarding)/diagnostic`.
  - `app/(auth)/email.tsx` & `app/(auth)/verify.tsx`: Passwordless email + first-time 6-digit OTP screens. Both currently hardcode `<Redirect href={user.has_completed_diagnostic ? '/(main)/home' : '/(onboarding)/diagnostic'} />` when `user` becomes non-null.
  - `app/(onboarding)/diagnostic.tsx` & `baseline.tsx`: 4-question self-report quiz + Noodle baseline reveal.
  - `app/(main)/_layout.tsx`: Bottom `<Tabs>` with `home` (**Path**) and `stats` (**Stats**).
  - `app/(main)/home.tsx`: Winding Bauhaus SVG road (`viewBox="0 0 320 730"`), 5 stage medallions with 3-star indicators, Cobalt section banner, Noodle cheerleader, and a hard guard: `if (!user.has_completed_diagnostic) return <Redirect href="/(onboarding)/diagnostic" />;`.
  - `app/(main)/stats.tsx`: Noodle profile card, monthly Check-In Calendar, Weekly XP SVG chart, Cognitive Pillar bars, and Sign Out button.
  - `app/exercise/[stageId].tsx`: Passage-based 3-option multiple-choice player consuming `EXERCISE_CATALOG` (`src/exercises/catalog.ts`) and calling `useProgressStore.completeStage(stageNumber, finalScore)` which requires a valid `Bearer` JWT token.
  - `app/paywall.tsx`: \$29 Lifetime Pro paywall opening Stripe Checkout via `WebBrowser.openAuthSessionAsync`.
- **Reusable Design System (`apps/mobile/src/theme/` & `src/components/`):**
  - `colors.ts`, `spacing.ts`, `typography.ts` — cleanly centralized tokens matching `docs/BRAND_DESIGN_SYSTEM.md`.
  - `Wordmark.tsx`, `AppText.tsx`, `Button.tsx`, `Surface.tsx`, `Input.tsx`, `ProgressBar.tsx` — ready to reuse directly in Scene A, Scene D CTA, Signal, Achievement, and Journey Preview.
  - `illustrations/BauhausHero.tsx`, `illustrations/NoodleBadge.tsx` (currently loads opaque `noodle.jpg` inside a bordered rounded square).

### 4. Backend API & Database Contracts (Verified)
- **Database (`apps/api/app/models/tables.py` & `alembic/versions/0001_initial_schema.py`):**
  - 5 PostgreSQL tables on Docker port `5433`: `users`, `magic_codes`, `diagnostic_profiles`, `stage_attempts`, `payments`.
- **Relevant Endpoints:**
  - `POST /auth/request-code` → `{ requires_code, email_sent, access_token?, user?, dev_code? }` (skips OTP if `user.is_verified == True`).
  - `POST /auth/verify-code` → `{ access_token, user }`.
  - `GET /auth/me` → `UserResponse` (`has_completed_diagnostic = user.diagnostic_profile is not None`).
  - `GET /progress/timeline` (Auth required) → `TimelineResponse` (Stages 1–5, `baseline_score` defaults to `42` even if `diagnostic_profiles` is absent, `should_show_paywall = not is_lifetime_pro and {1,2,3} <= completed`).
  - `POST /progress/stages/{stage_number}/complete` (Auth required) → Accepts `{ score: 0..100 }`, server computes `points_earned = max(40, round(base_xp * (0.5 + 0.5 * (score / 100))))`, inserts `StageAttempt`, and increments `current_user.clarity_points` unconditionally (**not currently idempotent** — addressed in Section H).
  - `GET /progress/stats` (Auth required) → Check-in dates, streaks, weekly XP, pillar breakdown.
  - `POST /billing/checkout-session`, `POST /billing/confirm-session`, `GET /billing/checkout-return` (302 auto-return), `POST /billing/webhook`.

---

## C. Asset Inventory

Every image and audio file under `apps/mobile/assets/` was inspected programmatically using `ffprobe` and `ffmpeg` RGBA/PCM analysis (without claiming subjective human listening).

### 1. Character Sprite Assets (`apps/mobile/assets/images/`)

| Current Filename | Proposed Normalized Filename | Size | Format & Canvas | Alpha Transparency Verification | Visible Pixel BBox `[L, T, R, B]` (`alpha > 16`) | Brain Body BBox `[L, T, R, B]` | Feet Anchor Y (`%`) | Sampled Pink | Purpose |
|---|---|---:|---|---|---|---|---:|---|---|
| `noodle.jpg` | `noodle.jpg` *(preserve)* | 87.9 KB | JPEG `1024×1024` (`yuvj420p`) | Opaque (`100%` `#F6EDE2` cream bg) | `[0, 0, 1023, 1023]` | — | `99.9%` | `#F66C94` | Legacy framed `NoodleBadge` & `app.json` web favicon |
| `noodle-idle-transaprent.png` | `noodle-idle.png` *(fix typo + hyphenate)* | 885.4 KB | PNG `1254×1254` (`rgba`) | **Verified genuine alpha:** corners `(0,0,0,0)`, `57.3%` `α=0`, zero checkerboard | `[82, 107, 1184, 1192]` (`1103×1086`) | `[180, 194, 976, 840]` (`796×646`, cx `46.1%`) | `95.1%` | `#FB6395` | Scene C entrance/idle, Journey Preview, Map cheerleader |
| `noodle_crouch.png` | `noodle-crouch.png` | 780.0 KB | PNG `1254×1254` (`rgba`) | **Verified genuine alpha:** corners `(0,0,0,0)`, `64.3%` `α=0`, zero checkerboard | `[194, 216, 1066, 1131]` (`873×916`) | `[214, 236, 994, 864]` (`780×628`, cx `48.2%`) | `90.2%` | `#FA6894` | Scene C anticipation crouch (`6.80s–6.96s`) |
| `noodle_jump.png` | `noodle-jump.png` | 833.1 KB | PNG `1254×1254` (`rgba`) | **Verified genuine alpha:** corners `(0,0,0,0)`, `62.8%` `α=0`, zero checkerboard | `[84, 72, 1135, 1122]` (`1052×1051`) | `[268, 190, 952, 818]` (`684×628`, cx `48.6%`) | `89.5%` | `#FA6393` | Scene C upward launch, apex & descent (`6.96s–8.00s`) |
| `noodle_celebrate.png` | `noodle-celebrate.png` | 924.9 KB | PNG `1254×1254` (`rgba`) | **Verified genuine alpha:** corners `(0,0,0,0)`, `56.4%` `α=0`, zero checkerboard | `[46, 100, 1199, 1198]` (`1154×1099`) | `[192, 192, 962, 844]` (`770×652`, cx `46.0%`) | `95.5%` | `#FA6094` | First Achievement screen ("Your first spark") & stage wins |

**Required Sprite Preparation Findings (Critical for Zero Pose-Switch Jitter):**
1. **Metadata cleanup:** Delete `apps/mobile/assets/images/noodle-idle-transaprent.png:Zone.Identifier` (89-byte Windows/WSL metadata file). No duplicate sprites exist.
2. **Canonical Noodle Pink Token:** Mean sampled pink across all 4 transparent sprites is **`#FA6394`** (to be added to `colors.ts` as `colors.neural.active = '#FA6394'`, `colors.neural.halo = 'rgba(250, 99, 148, 0.22)'`, `colors.neural.dormant = '#C8C2B6'`).
3. **Anchor & Scale Normalization (Preventing Position/Size Jumps):**
   - Visual inspection + pixel bounding-box analysis confirms all 4 PNGs share a `1254×1254` canvas, **but** their internal character scale and foot-sole baseline differ:
     - `noodle-crouch.png` has its sneaker soles at `90.2%` Y (`61px` higher than `noodle-idle.png`'s `95.1%` Y) and brain center shifted `+2.1%` right (`48.2%` vs `46.1%`). Rendering both at `(0, 0)` would make Noodle appear to **float upward** when crouching!
     - `noodle-jump.png` has a smaller in-canvas brain width (`684px` vs `796px` in `idle`, ratio `1.14x`) because Noodle's raised fists occupy the upper canvas.
   - **Recommended Normalization in Phase 1:** Keep lossless `512×512` (or `640×640`) optimized Web/Mobile-friendly PNGs (cutting memory footprint from `4 × 6.3 MB = 25 MB` decoded RGBA bitmap RAM down to `~4 MB` for instant zero-flicker GPU decoding!) **AND/OR** encode exact per-pose normalization constants (`POSE_NORMALIZATION` in `AnimatedNoodle.tsx`: `idle: { scale: 1.0, offsetX: 0, offsetY: 0 }`, `crouch: { scale: 1.02, offsetX: -0.021, offsetY: +0.049 }`, `jump: { scale: 1.13, offsetX: -0.025, offsetY: +0.035 }`, `celebrate: { scale: 1.03, offsetX: +0.001, offsetY: -0.004 }`) so the brain mass and ground contact line align to within **1 pixel** across pose swaps!
4. **Zero-Flicker Pose Switching:** Rather than mounting/unmounting `<Image source={...} />` on pose state changes (which causes a 1-frame decode flash on Android/Web), `<AnimatedNoodle />` will keep the active pose layers pre-mounted inside one shared animated transform container and toggle opacity `1 ↔ 0` instantaneously on the UI thread.

### 2. Audio Assets (`apps/mobile/assets/sounds/`)

All 10 required files exist (`48 kHz`, stereo MP3, ~193–201 kbps, total `746 KB`, zero `:Zone.Identifier` files):

| Exact Filename | Size | Total Duration | Leading Silence (`-40dB`) | Active Audio Window | Trailing Silence (`-40dB`) | Mean / Max dB | Spec Volume | Technical Audit Finding & Recommended Handling |
|---|---:|---:|---:|---:|---:|---|---:|---|
| `wordmark_sweep.mp3` | 73.2 KB | `3,024 ms` | **`369 ms`** | `~1,656 ms` | `999 ms` | `-37.8 / -17.4 dB` | `0.35` → **`0.75`** | **Very quiet (`-17.4 dB` peak) + `369ms` leading silence.** In Phase 1, trim first `340ms` of dead air (non-destructively or via `seekTo(0.34)`) and bump default gain to `0.75` so the sweep aligns crisply with the `0.8s–1.5s` right-to-left dissolve. |
| `scene_swoosh.mp3` | 49.6 KB | `2,040 ms` | `56 ms` | `~718 ms` | `1,266 ms` | `-27.2 / -6.7 dB` | `0.45` | Clean attack; `718ms` active swoosh matches the `4.0s–4.5s` leftward scene swipe cleanly. |
| `noodle_pop.mp3` | 97.4 KB | `4,032 ms` | `0 ms` | `~2,246 ms` | `1,786 ms` | `-21.3 / -1.4 dB` | `0.55` | Instant attack (`0ms`) for `4.5s` spring entrance. |
| `noodle_idle.mp3` | 49.6 KB | `2,040 ms` | `0 ms` | `~982 ms` | `1,058 ms` | `-23.0 / -0.9 dB` | `0.20` | Hot peak (`-0.9 dB`), so `0.20` volume is well-calibrated; trigger once at `5.15s`. |
| `noodle_jump.mp3` | 49.6 KB | `2,040 ms` | `0 ms` | `~590 ms` | `1,450 ms` | `-21.6 / -2.6 dB` | `0.50` | Crisp `590ms` launch sound; trigger at `6.95s` takeoff (right after `150ms` silent crouch anticipation). |
| `noodle_fall.mp3` | 73.2 KB | `3,024 ms` | `0 ms` | **`~2,667 ms`** | `357 ms` | **`-13.4 / -3.1 dB`** | `0.40` → **`0.24`** | **Loudest file (`-13.4 dB` mean) & `2.67s` long**, whereas descent is `7.4s–8.0s` (`600ms`) right before quiet `natural_ignite.mp3` (`-30.9 dB`). Attenuate to `0.24` and fade out over `7.85s–8.10s` so it never masks neural ignition! |
| `natural_ignite.mp3` | 193.6 KB | `8,040 ms` | **`192 ms`** | `~6,454 ms` | `1,394 ms` | `-30.9 / -12.0 dB` | `0.75` → **`0.90`** | Quiet peak (`-12.0 dB`) + `192ms` leading silence. Trigger at **`7.82s`** so audible onset hits right at `8.00s`; let its warm ambient tail decay naturally across CTA entrance (`9.8s–11.0s`) without extending the timeline; fade out cleanly if CTA is tapped early. |
| `cta_arrive.mp3` | 49.6 KB | `2,040 ms` | `30 ms` | `~1,000 ms` | `1,010 ms` | `-23.9 / -1.2 dB` | `0.35` | Clean arrival chime at `9.80s`. |
| `button_tap.mp3` | 13.3 KB | `528 ms` | `0 ms` | `~165 ms` | `363 ms` | `-27.3 / -1.2 dB` | `0.30` | Crisp `165ms` UI click for CTA & Signal colour taps. |
| `exercise_complete.mp3` | 97.4 KB | `4,032 ms` | `0 ms` | `~2,390 ms` | `1,642 ms` | `-19.4 / -1.4 dB` | `0.65` | Celebratory `2.39s` fanfare for First Achievement screen. |

- **Missing Assets:** None. All 4 character poses + original `noodle.jpg` + all 10 MP3s are present and verified.

---

## D. Architecture Proposal

### 1. Proposed Directory & Module Layout
Aligned with existing `apps/mobile/src/` (`@/theme`, `@/components`, `@/store`, `@/lib`, `@/api`) and `apps/mobile/app/`:

```text
apps/mobile/
├── assets/
│   ├── images/
│   │   ├── noodle.jpg                  # Preserved original framed asset
│   │   ├── noodle-idle.png             # Normalized filename (from noodle-idle-transaprent.png)
│   │   ├── noodle-crouch.png           # Normalized filename (from noodle_crouch.png)
│   │   ├── noodle-jump.png             # Normalized filename (from noodle_jump.png)
│   │   └── noodle-celebrate.png        # Normalized filename (from noodle_celebrate.png)
│   └── sounds/                         # Exact 10 MP3 filenames preserved
├── app/
│   ├── _layout.tsx                     # Hydrates authStore + onboardingStore before first route render
│   ├── index.tsx                       # Deterministic entry router / Awakening host (no route flicker)
│   ├── welcome/
│   │   ├── signal.tsx                  # Guest-playable Signal cognitive game
│   │   ├── spark.tsx                   # First Achievement ("Your first spark")
│   │   └── preview.tsx                 # Guest Journey Map Preview + "Save progress" CTA
│   ├── (auth)/                         # Reused email.tsx & verify.tsx (triggers guest sync post-auth)
│   ├── (onboarding)/                   # Preserved optional diagnostic.tsx & baseline.tsx (no longer a hard gate)
│   ├── (main)/                         # Preserved home.tsx (Path) & stats.tsx (Stats + Dev Reset hook in __DEV__)
│   ├── exercise/[stageId].tsx          # Dispatches Stage 1 → SignalGame (or catalog rounds for Stages 2–5)
│   └── paywall.tsx                     # Preserved Stripe Checkout paywall
└── src/
    ├── theme/
    │   └── colors.ts                   # Add neural: { dormant: '#C8C2B6', active: '#FA6394', halo: 'rgba(250,99,148,0.22)' }
    ├── lib/
    │   ├── storage.ts                  # Preserved JWT SecureStore + new AsyncStorage JSON helpers
    │   ├── haptics.ts                  # Cross-platform expo-haptics wrapper (no-op on Web / unsupported)
    │   └── soundController.ts          # Singleton preloaded expo-audio manager with one-shot event latch & mute support
    ├── store/
    │   ├── authStore.ts                # Extended to trigger guest result sync after login/verify
    │   ├── onboardingStore.ts          # Versioned persisted flags + pending guest attempt + soundMuted + devReset
    │   └── progressStore.ts            # Preserved timeline/stats store + syncGuestAttempt action
    └── features/
        ├── awakening/
        │   ├── AwakeningSequence.tsx   # Single continuous canvas orchestrating Scenes A→B→C→D + overlay controls
        │   ├── constants.ts            # Master 11.0s cue sheet, volumes, easing curves, POSE_NORMALIZATION
        │   ├── types.ts                # Scene IDs, audio cue keys, graph & doodle types
        │   ├── scenes/
        │   │   ├── WordmarkScene.tsx   # Scene A (0.0–1.5s): Centered wordmark + right-to-left soft-edge wipe
        │   │   ├── ThoughtScene.tsx    # Scene B (1.5–4.5s): Staggered editorial question + 30 drifting SVG doodles + auto left swipe
        │   │   ├── NoodleScene.tsx     # Scene C (4.5–8.0s): Spring pop, dialogue, idle gesture, crouch → jump → fall exit
        │   │   └── NeuralScene.tsx     # Scene D (8.0–11.0s+): BFS pink neural wave + spring CTA + gentle idle pulses
        │   ├── components/
        │   │   ├── FloatingDoodles.tsx # Deterministic Halton/seeded 30 SVG intellectual doodles driven by 2 shared phase clocks
        │   │   ├── AnimatedNoodle.tsx  # Multi-layer pre-decoded sprite switcher with squash/stretch & foot-anchor alignment
        │   │   ├── NeuralNetwork.tsx   # Responsive 24-node curved SVG graph with BFS distance-scheduled pulses
        │   │   └── AwakeningControls.tsx # Discreet safe-area Mute toggle + Skip button + dev replay hook
        │   └── hooks/
        │       ├── useAwakeningTimeline.ts # Single elapsed-ms master clock + AppState pause/cleanup + cue dispatcher
        │       └── useIntroAudio.ts    # Preloads & binds soundController cues to timeline milestones
        └── games/
            └── signal/
                ├── SignalGame.tsx      # Reusable Stroop interference game engine (used by both Guest /welcome/signal & Stage 1)
                ├── signalGenerator.ts  # Deterministic-constraints round generator (no >2 repeats, balanced ink/word conflict)
                ├── SignalColorBlindToggle.tsx # Non-colour-dependent Shape/Direction interference mode toggle
                └── types.ts            # SignalAttemptResult schema (v1)
```

### 2. Key Architectural Decisions & Trade-Offs
1. **Single Continuous Stage (`AwakeningSequence.tsx`), Not Route-Per-Scene:**
   - Mounting 4 overlapping absolute layers on one persistent `#F5F0E6` Warm Cream stage eliminates white navigation flashes, prevents asset reload jitter, and lets Scene B swipe left at `4.0s` while Scene C is already warm underneath, and lets Noodle fall offscreen at `7.8s–8.0s` directly over the emerging dormant neural graph of Scene D.
2. **UI-Thread Master Clock + Deterministic Milestone Dispatcher (`useAwakeningTimeline.ts`):**
   - Instead of 15 scattered `setTimeout` calls across 4 child components, one central clock drives a Reanimated `elapsedMs` `SharedValue` (`0 → 11000`) for 60–120 FPS UI-thread interpolation while a single monotonic `requestAnimationFrame` / milestone cursor fires idempotent one-shot side effects (audio cues, pose switches, haptics) backed by a `firedCuesRef: Set<CueId>` latch (immune to React 19 Strict Mode double-effects).
3. **2 Shared Phase Clocks for 30 Floating Doodles (Performance Optimization):**
   - Running 90 independent `withRepeat` animations (X, Y, rotation × 30 doodles) creates unnecessary worklet overhead on mid-range Android phones and Web. Instead, `FloatingDoodles.tsx` drives **one continuous `phase` SharedValue (`0 → 2π`)** and computes each doodle's deterministic `(dx, dy, dRot)` using precomputed per-doodle frequency multipliers `(1, 2)` and phase offsets `φ_i` on the UI thread — delivering rich, independent organic motion at a fraction of the CPU/GPU cost!
4. **Reusable Winding Map Component Extraction:**
   - Extract the winding Bauhaus SVG S-road and stage medallions from `app/(main)/home.tsx` into a shared presentational component (`src/components/JourneyMapCanvas.tsx`) so **both** the authenticated `home.tsx` tab and the unauthenticated Guest Journey Preview (`app/welcome/preview.tsx`) render the **exact same visual map** without duplicating 250 lines of SVG layout code.

---

## E. Final Cinematic Storyboard & Timeline

> **Audio-Calibrated Adjustments from Audit:**
> - `wordmark_sweep.mp3` has `369ms` leading silence → seek to `0.34s` on preload (or trim in Phase 1) so the sweep starts audibly at `0.80s` at gain `0.75`.
> - `noodle_jump.mp3` fires at `6.96s` (the exact upward release frame right after the `160ms` silent crouch anticipation at `6.80s`, which makes the physical launch feel 2x punchier).
> - `noodle_fall.mp3` plays at `7.40s` at gain `0.24` and fades out over `7.85s–8.10s` so it clears the mix for `natural_ignite.mp3`.
> - `natural_ignite.mp3` has `192ms` leading silence → triggers at `7.82s` at gain `0.90` so audible ignition locks onto `8.00s`!

| Time (s) | Scene | Visual Choreography & Transforms | Active Sprite | Audio Cue (Gain) | Haptic Event | Reduced-Motion Alternative |
|---:|---|---|---|---|---|---|
| **0.00s** | **A: The Silence** | Full-screen `#F5F0E6` Warm Cream. Hero `rewire.` wordmark (`72px`, `#171717`, `-0.05em`) centered perfectly still. Discreet `Mute` & `Skip` controls fade in (`opacity 0 → 0.7`) in top safe area. | — | — | — | Identical crisp centered hold (`0.0–0.7s`). |
| **0.80s** | **A: The Silence** | Right-to-left progressive ink wipe (`0.80s → 1.48s`): an animated Cream wipe mask with a multi-step soft feathered leading edge translates from `right: 0%` → `right: 105%`, erasing from the period `.` leftward to `r`. | — | `wordmark_sweep.mp3` (`0.75`, seek `0.34s`) | — | Cross-fade wordmark opacity `1 → 0` over `350ms` (`0.70s–1.05s`). |
| **1.50s** | **B: Wandering Mind** | 30 deterministic SVG doodles (flask, `π`, `E=mc²`, atom, lightbulb, `?`, spiral, triangle, infinity, pencil, mini-neuron, star) drift gently at `8–16%` opacity in Ink, Cobalt, Mustard, Vermilion. Central editorial question reveals in 3 staggered lines (`120ms` stagger, `translateY: 14 → 0`, `opacity: 0 → 1`):<br>Line 1: *"When was the last time"*<br>Line 2: *"you solved something"*<br>Line 3: **`"without AI?"`** (`#243BC5` Cobalt). | — | — | — | Doodles static at subtle opacity; 3 text lines fade in cleanly (`200ms`) with zero vertical travel. |
| **4.00s** | **B → C Transition** | Entire Scene B container translates automatically offscreen left (`translateX: 0 → -screenWidth * 1.08`, `480ms`, `Easing.bezier(0.32, 0.72, 0, 1)`). Zero user swipe required. | — | `scene_swoosh.mp3` (`0.45`) | — | `250ms` opacity cross-fade from Scene B to Scene C (no full-screen lateral slide). |
| **4.50s** | **C: Meet Noodle** | Noodle springs upward into center stage (`translateY: +90 → -10 → 0`, `scaleX: 0.88 → 1.04 → 1.0`, `scaleY: 1.14 → 0.96 → 1.0`, spring `damping: 13, stiffness: 190`). | `noodle-idle.png` | `noodle_pop.mp3` (`0.55`) | `ImpactLight` | Noodle fades in at center (`scale: 0.96 → 1.0`, `250ms`, no bounce). |
| **5.00s** | **C: Meet Noodle** | Staggered challenge copy reveals below Noodle:<br>Line 1 (`5.00s`): **"AI had its turn."** (`#171717`)<br>Line 2 (`5.35s`): **"Now it’s yours."** (`#243BC5` Cobalt)<br>At `5.20s`, Noodle gives a playful `-4° → +3° → 0°` head/body tilt + gentle idle breathing float (`±4px`). | `noodle-idle.png` | `noodle_idle.mp3` (`0.20` at `5.20s`, once) | — | Dialogue fades in cleanly; Noodle remains calm without rotation/bobbing. |
| **6.80s** | **C: Anticipation** | **Anticipation Crouch (`6.80s–6.96s`):** Instant opacity swap to `noodle-crouch.png` (foot-anchor aligned) + squash (`scaleX: 1.10, scaleY: 0.86, translateY: +14px`). Dialogue begins fading out (`opacity 1 → 0` by `7.25s`). | `noodle-crouch.png` | — | — | Skip jump/fall physics; Noodle + dialogue fade out gracefully (`6.4s–6.8s`). |
| **6.96s** | **C: Launch & Apex** | **Upward Launch (`6.96s–7.40s`):** Swap to `noodle-jump.png`, stretch (`scaleX: 0.91, scaleY: 1.12 → 1.0`), slight `-6°` takeoff tilt, decelerating upward arc (`translateY: +14 → -145px`, `Easing.out(Easing.cubic)`). | `noodle-jump.png` | `noodle_jump.mp3` (`0.50`) | `ImpactLight` | — |
| **7.40s** | **C: Gravity Exit** | **Downward Acceleration (`7.40s–8.00s`):** Nose-over rotation (`-6° → +8°`), gravity-driven quadratic acceleration (`translateY: -145 → +screenHeight * 0.75`, `Easing.in(Easing.quad)`), completely below bottom edge by `8.00s`. | `noodle-jump.png` | `noodle_fall.mp3` (`0.24`, fades out by `8.10s`) | — | — |
| **8.00s** | **D: Neural Ignition** | Full-screen responsive SVG graph (24 organic neurons + 34 curved cubic-Bezier axons) appears in dormant warm grey (`#C8C2B6`). Central seed neuron expands (`r: 6 → 11 → 7.5`) and ignites in **Noodle Pink (`#FA6394`)** with soft halo (`rgba(250,99,148,0.22)`). Travelling pink pulses race outward along BFS hops (Hop 1: `8.15–8.65s`, Hop 2: `8.65–9.20s`, Hop 3: `9.20–9.75s`), illuminating each neuron upon arrival. | — | `natural_ignite.mp3` (`0.90`, started at `7.82s`) | `Selection` pulse at `8.05s` | Graph appears at `7.0s` and smoothly transitions node/edge opacity from dormant grey to soft pink over `600ms` without fast travelling particles; CTA enters early at `7.6s`. |
| **9.80s** | **D: CTA Arrival** | Bottom editorial CTA card springs upward (`translateY: +110 → 0`, `opacity: 0 → 1`, spring `damping: 16, stiffness: 170`) over translucent cream gradient Veil (`#F5F0E6` solid backing under text for WCAG AA contrast):<br>• Heading: **"Your mind. Your move."**<br>• Cobalt Button: **"Start thinking →"**<br>• Microcopy: *"No AI. Just you."* | — | `cta_arrive.mp3` (`0.35`) | `ImpactLight` | Enters with `250ms` fade at `7.6s` so reduced-motion users can act immediately. |
| **11.00s+** | **D: Interactive Idle** | Main choreography complete. `Skip` button hides (already at CTA). Neural graph breathes gently (3–4 nodes pulse softly every `2.8s` at low amplitude; no audio replay). Pressing **"Start thinking →"** plays `button_tap.mp3`, fires haptic, sets `rewire:intro_completed:v1 = true`, and routes to `/welcome/signal` with duplicate-tap lock. | — | `button_tap.mp3` (`0.30` on press) | `ImpactMedium` on press | Static illuminated pink neural graph + interactive CTA. |

---

## F. Phased Implementation Roadmap

All tasks below are marked `[ ]` (Not Started) until plan approval.

---

### Phase 0 — Repository Audit & Technical Preparation
- **Objective:** Verify baseline repo architecture, asset dimensions/durations, SDK 58 package compatibility, and establish this implementation plan.
- **Dependencies & Prerequisites:** Access to `/home/danish/rewire`.
- **Implementation Tasks:**
  - [x] Audit git branches, commit history, and 16 untracked files in working tree.
  - [x] Verify Expo SDK 58 (`^58.1.3`), React 19.3, Reanimated `4.7.1`, SVG `15.16.0`, and `bundledNativeModules.json` compatibility.
  - [x] Programmatically audit all 5 character images (alpha channels, bounding boxes, brain pink `#FA6394`, foot anchors) and all 10 MP3 audio files (durations, dB levels, leading/trailing silence).
  - [x] Audit existing FastAPI endpoints, SQLAlchemy models, and Zustand stores.
  - [x] Author `docs/implementation-plans/AWAKENING_IMPLEMENTATION_PLAN.md` and present for approval.
- **Modified / Created Files:** `docs/implementation-plans/AWAKENING_IMPLEMENTATION_PLAN.md` (created).
- **Acceptance Criteria & Definition of Done:** Complete, repository-accurate plan created with zero mutations to app code, dependencies, assets, or git state.

---

### Phase 1 — Branch Setup, Asset Preparation & Animation/Audio Foundation
- **Objective:** Create feature branch `feat/awakening-onboarding`, normalize Noodle sprite filenames & anchors, install the 3 Expo Go SDK 58 packages, and build the reusable persistence, haptics, preloader, audio controller, and master timeline hooks.
- **Dependencies & Prerequisites:** User approval of this plan.
- **Concrete Implementation Tasks:**
  - [x] Create git branch `feat/awakening-onboarding` from `exercises` (`a68f0e5`) without losing any untracked assets.
  - [x] Remove `apps/mobile/assets/images/noodle-idle-transaprent.png:Zone.Identifier` after verifying `noodle-idle-transaprent.png` integrity.
  - [x] Normalize the 4 PNG sprite filenames to `noodle-idle.png`, `noodle-crouch.png`, `noodle-jump.png`, `noodle-celebrate.png` (preserving `noodle.jpg`), and trim `wordmark_sweep.mp3`'s `340ms` leading dead air (or configure exact `seekTo` offset) if approved.
  - [x] Install SDK 58 compatible dependencies: `npx expo install expo-audio expo-haptics @react-native-async-storage/async-storage -- --legacy-peer-deps` (plus `react-native-worklets` required by Reanimated 4).
  - [x] Extend `apps/mobile/src/theme/colors.ts` with `neural` tokens (`dormant: '#C8C2B6'`, `active: '#FA6394'`, `halo: 'rgba(250, 99, 148, 0.22)'`, `subtle: '#FDE8F0'`).
  - [x] Create `apps/mobile/src/lib/haptics.ts` (safe wrapper around `expo-haptics` respecting platform availability & reduced motion).
  - [x] Create `apps/mobile/src/lib/soundController.ts` using `expo-audio` (`createAudioPlayer` pool for the 10 bundled MP3s, calibrated gain table, one-shot latch per session, smooth `fadeOutAndStop`, mute toggle, Web autoplay `NotAllowedError` silent catch + post-gesture unlock, and `AppState` background pause/cleanup).
  - [x] Create `apps/mobile/src/store/onboardingStore.ts` backed by `AsyncStorage` with versioned keys (`rewire:intro_completed:v1`, `rewire:guest_signal_result:v1`, `rewire:guest_result_synced:v1`, `rewire:sound_muted:v1`) + `__DEV__` reset action.
  - [x] Create `apps/mobile/src/features/awakening/types.ts`, `constants.ts` (including `POSE_NORMALIZATION` metrics and timeline cue table), `hooks/useAwakeningTimeline.ts`, `hooks/useIntroAudio.ts`, and `components/AwakeningControls.tsx` (discreet Mute + Skip controls).
- **Existing Files Modified:** `apps/mobile/package.json`, `apps/mobile/package-lock.json`, `apps/mobile/app.json` (if `expo-audio` adds a config plugin), `apps/mobile/src/theme/colors.ts`.
- **New Files Created:** `src/lib/haptics.ts`, `src/lib/soundController.ts`, `src/store/onboardingStore.ts`, `src/features/awakening/{types.ts,constants.ts}`, `src/features/awakening/hooks/{useAwakeningTimeline.ts,useIntroAudio.ts}`, `src/features/awakening/components/AwakeningControls.tsx`.
- **Required Packages:** `expo-audio@~58.0.12`, `expo-haptics@~58.0.8`, `@react-native-async-storage/async-storage@2.2.0`.
- **Technical Considerations:** Preload all 4 PNG sprites via `Asset.loadAsync([...])` before starting the clock at `t = 0` (capped with a `1200ms` safety timeout so slow Web connections never hang on a blank screen).
- **Acceptance Criteria & Testing Procedure:**
  - `npm --prefix apps/mobile run typecheck` passes with 0 errors.
  - `onboardingStore` hydrates deterministically on Native and Web; Mute toggle persists across reloads; `soundController` never throws when Web blocks autoplay.
- **Estimated Effort:** ~1.5 hours.
- **Risks & Mitigation:** `expo-audio` API differences from legacy `expo-av` → inspect installed `node_modules/expo-audio/build` TypeScript definitions directly before coding `soundController.ts`.
- **Definition of Done / Checklist:** All Phase 1 checkboxes complete, `tsc --noEmit` green, assets normalized and verified.

---

### Phase 2 — Cinematic Scenes A & B (The Silence & The Wandering Mind)
- **Objective:** Build Scene A (`0.0–1.5s` centered wordmark + right-to-left soft-edge ink dissolve) and Scene B (`1.5–4.5s` 30 floating SVG intellectual doodles + staggered editorial question + automatic `4.0s` leftward scene swipe).
- **Dependencies & Prerequisites:** Phase 1 complete.
- **Concrete Implementation Tasks:**
  - [x] Build `src/features/awakening/scenes/WordmarkScene.tsx`:
    - Exact centered `<Wordmark size="hero" />` (`rewire.`).
    - Hold `0.0–0.8s`; from `0.8–1.5s`, animate a Warm Cream (`#F5F0E6`) wipe overlay translating from right to left across the measured wordmark width with a 3-band translucent soft leading edge (`0.25`, `0.6`, `1.0` cream alpha strips — zero third-party gradient dependency, 100% flat Bauhaus compatible!).
  - [x] Build `src/features/awakening/components/FloatingDoodles.tsx`:
    - 30 deterministic seeded positions (Halton low-discrepancy distribution with central safe-zone exclusion around the headline so doodles frame rather than collide with text!).
    - Custom lightweight SVG paths (`viewBox="0 0 24 24"`) for chemistry flask, `π`, `∑ / x²`, atom orbits, lightbulb, `?`, spiral, Bauhaus triangle/circle, star, pencil, `∞`, and mini-neuron in low-opacity (`0.10–0.20`) Ink, Cobalt, Mustard, and Vermilion.
    - Driven by a single shared Reanimated phase value on the UI thread (zero React rerenders).
  - [x] Build `src/features/awakening/scenes/ThoughtScene.tsx`:
    - Staggered 3-line editorial typography: *"When was the last time"* / *"you solved something"* / **`"without AI?"`** (`#243BC5` Cobalt).
    - Automatic horizontal exit swipe (`4.00s–4.48s`) translating `0 → -screenWidth * 1.08` synchronized with `scene_swoosh.mp3`.
- **Existing Files Modified:** None (isolated feature components, testable via temporary dev preview toggle).
- **New Files Created:** `src/features/awakening/scenes/WordmarkScene.tsx`, `src/features/awakening/components/FloatingDoodles.tsx`, `src/features/awakening/scenes/ThoughtScene.tsx`.
- **Acceptance Criteria & Testing Procedure:**
  - Wordmark erases smoothly from `.` leftward to `r` with zero white flash and locks audibly to `wordmark_sweep.mp3`.
  - Question is effortlessly legible on `360×640` compact phones through `430×932` large phones and Web; Scene B swipes left automatically at `4.0s` synchronized with `scene_swoosh.mp3`.
  - Reduced-motion mode replaces doodle drift & lateral swipe with clean cross-fades.
- **Estimated Effort:** ~2 hours.
- **Risks & Mitigation:** Doodles overlapping central question on narrow screens → apply an elliptical center exclusion zone (`rx = 42% width, ry = 18% height`) where doodle opacity is capped at `0.05` or pushed to outer margins.
- **Definition of Done / Checklist:** Scenes A & B verified at 60 FPS + `tsc --noEmit` green.

---

### Phase 3 — Cinematic Scene C (Meet Noodle)
- **Objective:** Implement physically expressive rubber-hose sprite choreography for Noodle (`4.5–8.0s`): spring entrance, staggered challenge dialogue, subtle idle gesture, crouch anticipation, upward jump arc, and gravity-driven downward exit.
- **Dependencies & Prerequisites:** Phase 1 complete.
- **Concrete Implementation Tasks:**
  - [x] Build `src/features/awakening/components/AnimatedNoodle.tsx`:
    - Pre-mounts `noodle-idle.png`, `noodle-crouch.png`, `noodle-jump.png` (and supports `noodle-celebrate.png` for Phase 7) inside a unified anchor-normalized stage box (`220×220` logical units, responsive on compact screens).
    - Applies `POSE_NORMALIZATION` per-pose scale and `(offsetX, offsetY)` so Noodle's brain mass and sneaker ground line never pop when switching sprites.
    - Exposes UI-thread `SharedValue` inputs for `translateY`, `scaleX`, `scaleY`, `rotateDeg`, and `activePose`.
  - [x] Build `src/features/awakening/scenes/NoodleScene.tsx`:
    - `4.50s`: Upward spring bounce + squash-and-stretch (`noodle_pop.mp3` + light haptic).
    - `5.00s` & `5.35s`: Staggered editorial dialogue **"AI had its turn."** / **"Now it’s yours."**
    - `5.20s`: Single expressive tilt/nod gesture with `noodle_idle.mp3` (fired once).
    - `6.80s–6.96s`: Crouch pose switch + downward vertical compression (`scaleY: 0.86, scaleX: 1.10, translateY: +14`).
    - `6.96s–7.40s`: Jump pose switch + upward spring release (`-145px` apex, `-6°` tilt, `noodle_jump.mp3`).
    - `7.40s–8.00s`: Gravity acceleration downward (`Easing.in(Easing.quad)`, `+8°` forward arc, `noodle_fall.mp3` attenuated & faded) exiting completely below `screenHeight` by `8.00s` while dialogue fades cleanly.
- **New Files Created:** `src/features/awakening/components/AnimatedNoodle.tsx`, `src/features/awakening/scenes/NoodleScene.tsx`.
- **Acceptance Criteria & Testing Procedure:**
  - Zero rectangular border, white halo, or 1-frame blank flicker during `idle → crouch → jump` transitions.
  - Character motion exhibits genuine anticipation (`160ms` crouch hold), apex hang-time, and quadratic gravity fall rather than linear robotic translation.
- **Estimated Effort:** ~2 hours.
- **Risks & Mitigation:** Android GPU texture eviction before `6.8s` → keeping all 3 sprites mounted at `opacity: 0` with `fadeDuration={0}` forces Android/iOS/Web to keep decoded textures warm in GPU memory.
- **Definition of Done / Checklist:** Scene C verified visually + audio synced + `tsc --noEmit` green.

---

### Phase 4 — Cinematic Scene D (Neural Ignition & CTA Arrival)
- **Objective:** Build the responsive biological neural network (`8.0–11.0s+`) with BFS wave propagation in Noodle Pink (`#FA6394`), synchronized with `natural_ignite.mp3`, culminating in the spring entrance of **"Your mind. Your move. / Start thinking →"**.
- **Dependencies & Prerequisites:** Phase 1 complete.
- **Concrete Implementation Tasks:**
  - [x] Build a deterministic organic graph generator (`src/features/awakening/components/neuralGraph.ts`) producing **24 nodes** in normalized `(0..1, 0..1)` screen coordinates (seeded organic jittered radial rings around center `(0.5, 0.42)` so the CTA bottom zone `y > 0.74` stays uncluttered) connected by **34 curved cubic-Bezier axons**, precomputing exact **BFS hop depth (0..3)** and continuous arrival timestamps (`t_arrive` between `8.00s` and `9.75s`) from the central seed neuron.
  - [x] Build `src/features/awakening/components/NeuralNetwork.tsx`:
    - Renders dormant warm-grey (`#C8C2B6`) curved axons and neurons at `8.00s`.
    - As `elapsedMs` crosses each edge's `[t_start, t_end]` window, animates a travelling pink electrical signal bead along the Bezier curve + illuminates the pathway in `#FA6394`.
    - As `elapsedMs` reaches each child neuron's `t_arrive`, transitions fill `#C8C2B6 → #FA6394`, pops radius (`1.0 → 1.45 → 1.08`), and reveals a soft translucent halo (`rgba(250,99,148,0.22)` — zero neon blur filters!).
    - Post-`11.0s` idle mode: gentle low-amplitude breathing pulse across 4 key hub neurons (`2.8s` period) that pauses automatically when unmounted or backgrounded.
  - [x] Build `src/features/awakening/scenes/NeuralScene.tsx`:
    - Hosts `<NeuralNetwork />` (`pointerEvents="none"`) + bottom editorial CTA dock entering at `9.80s` (`cta_arrive.mp3` + light haptic):
      - Heading: **"Your mind. Your move."**
      - Primary Cobalt `<Button />`: **"Start thinking →"**
      - Microcopy: *"No AI. Just you."*
    - Ensures full Warm Cream readability backing behind CTA copy and `zIndex` priority so neural SVG never blocks taps.
- **New Files Created:** `src/features/awakening/components/neuralGraph.ts`, `src/features/awakening/components/NeuralNetwork.tsx`, `src/features/awakening/scenes/NeuralScene.tsx`.
- **Acceptance Criteria & Testing Procedure:**
  - Activation visibly radiates outward along connected pathways from the center neuron (strictly BFS causal order, never random blinking).
  - Cross-platform verified on both native SVG (`react-native-svg`) and Expo Web DOM SVG (`tsc --noEmit` + 60 FPS check).
  - CTA button responds immediately even at `10.1s` while the final outer neurons finish settling, with duplicate-navigation lock.
- **Estimated Effort:** ~2.5 hours.
- **Risks & Mitigation:** `useAnimatedProps` differences on `react-native-web` SVG paths → compute Bezier midpoint/quarter-point bead coordinates via pure Reanimated worklet math on `<AnimatedCircle />` / stroke opacity, avoiding fragile web `strokeDashoffset` quirks!
- **Definition of Done / Checklist:** Scene D verified on mobile & web + `tsc --noEmit` green.

---

### Phase 5 — Complete Cinematic Integration, Persistence & Dev Reset
- **Objective:** Assemble Scenes A–D into `AwakeningSequence.tsx`, wire versioned first-launch persistence, `Skip` / `Mute` / `AppState` lifecycle handling, and a `__DEV__` replay mechanism, and test the full 11-second opening end-to-end before adding guest gameplay.
- **Dependencies & Prerequisites:** Phases 1–4 complete.
- **Concrete Implementation Tasks:**
  - [x] Build `src/features/awakening/AwakeningSequence.tsx` combining `WordmarkScene`, `ThoughtScene`, `NoodleScene`, `NeuralScene`, and `AwakeningControls` on one seamless Warm Cream canvas.
  - [x] Wire **Skip** control: stops active audio cleanly, sets `rewire:intro_completed:v1 = true`, fires light tap haptic, and navigates directly to `/welcome/signal`.
  - [x] Wire **Start thinking →** CTA: plays `button_tap.mp3`, stops remaining `natural_ignite.mp3` tail smoothly, sets `rewire:intro_completed:v1 = true`, and replaces route to `/welcome/signal`.
  - [x] Wire **AppState interruption handling:** if app backgrounds mid-cinematic (`< 9.8s`), pause audio & clock and resume cleanly on foreground; if app is killed before `Start thinking` or `Skip`, `rewire:intro_completed:v1` remains unset so the cinematic replays cleanly on next launch.
  - [x] Wire hydration gate in `app/_layout.tsx` & `app/index.tsx` (with temporary placeholder `/welcome/signal` route for Phase 5 verification) so returning users never flash the cinematic.
  - [x] Add a `__DEV__`-only **"Replay Awakening & Reset Guest State"** card at the bottom of `app/(main)/stats.tsx` (and a `?reset_intro=1` query param hook in `__DEV__` on Web) for effortless Loom walkthrough recording, completely hidden in production builds.
- **Existing Files Modified:** `apps/mobile/app/_layout.tsx`, `apps/mobile/app/index.tsx`, `apps/mobile/app/(main)/stats.tsx`.
- **New Files Created:** `src/features/awakening/AwakeningSequence.tsx`, `app/welcome/_layout.tsx`, `app/welcome/signal.tsx` *(stub replaced in Phase 6)*.
- **Acceptance Criteria & Testing Procedure:**
  - Fresh launch plays Scenes A → B → C → D seamlessly in ~11.0s with zero flashes or duplicate audio.
  - Closing before completion replays on next open; pressing Skip or Start thinking persists `rewire:intro_completed:v1` and prevents back-navigation replay.
- **Estimated Effort:** ~1.5 hours.
- **Definition of Done / Checklist:** Full 11s cinematic verified end-to-end on mobile & web; dev reset verified.

---

### Phase 6 — Signal Cognitive Game & Guest Gameplay Foundation
- **Objective:** Build **Signal** — a fast, tactile 7-round Stroop inhibitory-control game (+ non-colour-dependent accessible interference toggle) that works 100% offline/unauthenticated for guests AND serves as Stage 1 (*Focus & Signal*) for authenticated players.
- **Dependencies & Prerequisites:** Phase 5 complete.
- **Concrete Implementation Tasks:**
  - [ ] Build `src/features/games/signal/types.ts` & `signalGenerator.ts`:
    - Generates **7 quick rounds** using our 3 high-contrast Bauhaus primary inks:
      - **RED** (`#D94A38` Vermilion), **BLUE** (`#243BC5` Cobalt), **GOLD / YELLOW** (`#C8961E` darkened accessible Mustard for text contrast on `#FAF7EF` surface, paired with `#E5B94B` swatch!).
    - Enforces genuine Stroop interference (Round 1 warm-up incongruent pair, Rounds 2–7 guaranteed conflicting word vs. ink colour, max 2 identical correct answers in a row, balanced answer distribution).
  - [ ] Build **Accessible Non-Colour Mode (`SignalColorBlindToggle.tsx`):**
    - One-tap **"Symbol mode"** pill in the top corner switches the game to a **Directional Stroop Interference** variant (e.g., an arrow pointing **LEFT `←`** containing the word **`RIGHT`** — *"Tap the arrow direction, not the word"*, or shape + pattern badges on the 3 buttons) so colour-blind users get the exact same inhibitory-control workout without relying on colour perception!
  - [ ] Build `src/features/games/signal/SignalGame.tsx`:
    - Top bar: simple progress bar (`1/7 → 7/7`), discreet Symbol Mode toggle, Mute toggle.
    - Minimal instruction: **"Tap the ink colour, not the word."**
    - Central Bauhaus stimulus card with spring pop transition (`160ms`) between rounds.
    - 3 large (`>= 60px` height) tactile answer buttons with colour swatch + clear label (+ distinct geometric icon: Circle / Triangle / Square so colour is never the sole cue).
    - Immediate visual + haptic + `button_tap.mp3` feedback (`260ms` green check pulse on correct; `450ms` calm inline highlight showing the true ink colour on mistake — zero punitive failure screen, no countdown stress timer!).
    - Tracks `roundsTotal`, `roundsCorrect`, `accuracyPct`, and `durationMs` separately.
  - [ ] Wire `app/welcome/signal.tsx` for guest play:
    - Saves `GuestSignalResult` (`v1`, with `attemptId` UUID, `accuracyPct`, `durationMs`, `provisionalXp`, `completedAt`) to `onboardingStore` (`AsyncStorage`) and navigates (`router.replace`) to `/welcome/spark`.
    - Handles mid-game app restart cleanly (resets cleanly to Round 1 of Signal without replaying the 11s Awakening cinematic).
  - [ ] Wire `app/exercise/[stageId].tsx` so `stageNumber === 1` renders `<SignalGame />` for authenticated replays while Stages 2–5 continue rendering `EXERCISE_CATALOG` cleanly!
- **Existing Files Modified:** `apps/mobile/app/welcome/signal.tsx`, `apps/mobile/app/exercise/[stageId].tsx`, `apps/api/app/routers/progress.py` *(update Stage 1 title/subtitle metadata to `"Signal — Stroop Interference"` / `"1 min"` if Decision 1A is approved)*.
- **New Files Created:** `src/features/games/signal/{types.ts,signalGenerator.ts,SignalColorBlindToggle.tsx,SignalGame.tsx}`.
- **Acceptance Criteria & Testing Procedure:**
  - Playable from `Start thinking →` with FastAPI completely offline (zero network calls during guest gameplay).
  - Yellow/Mustard stimulus meets readable contrast against `#FAF7EF` card surface; Symbol Mode works end-to-end without colour reliance.
  - Result persists across app reload in `AsyncStorage`.
- **Estimated Effort:** ~2.5 hours.
- **Definition of Done / Checklist:** Guest Signal + Stage 1 replay + Symbol Mode verified + `tsc --noEmit` green.

---

### Phase 7 — First Achievement ("Your First Spark") & Guest Journey Map Preview
- **Objective:** Deliver the emotional payoff at `35–60s`: celebrating Noodle + real grounded metrics + Focus pillar activation (`app/welcome/spark.tsx`), followed by the winding Bauhaus Journey Map Preview (`app/welcome/preview.tsx`) inviting the user to save their progress.
- **Dependencies & Prerequisites:** Phase 6 complete.
- **Concrete Implementation Tasks:**
  - [ ] Build `app/welcome/spark.tsx` (**First Achievement**):
    - Celebrating Noodle (`noodle-celebrate.png` via `<AnimatedNoodle pose="celebrate" />`) enters with joyful spring bounce, `exercise_complete.mp3`, and `NotificationSuccess` haptic.
    - Staggered editorial copy: **"Your first spark."** / *"You just completed your first cognitive workout."*
    - **Strictly Grounded Metrics Card** (zero fabricated "% sharper" claims):
      - Actual Accuracy (`e.g., 7/7 · 100%` or `6/7 · 86%`)
      - Completion Time (`e.g., 18.4s`)
      - Provisional XP Earned (`e.g., +120 XP`, computed with the exact server formula `max(40, round(120 * (0.5 + 0.5 * accuracy/100)))` so provisional XP matches post-sync XP 1:1!)
    - **Focus & Signal Pillar Activation Card:** Mini animated pink-to-cobalt neural node badge showing **Pillar 1: Focus & Signal — Activated**.
    - Primary Cobalt CTA: **"See your journey →"** → `/welcome/preview`.
  - [ ] Extract `src/components/JourneyMapCanvas.tsx` from `app/(main)/home.tsx` so both `home.tsx` and `app/welcome/preview.tsx` share the exact winding Bauhaus S-road SVG + 3-star medallions + Noodle cheerleader.
  - [ ] Build `app/welcome/preview.tsx` (**Guest Journey Map Preview**):
    - Uses local static stage metadata + the guest's `GuestSignalResult` (zero authenticated `/progress/timeline` call!).
    - Shows **Stage 1 (Signal)** completed with earned stars (`1–3` stars) & green checkmark, **Stage 2 (Constraint Deduction Matrix)** unlocked & pulsing next, and upcoming Stages 3–5 along the winding road.
    - Editorial save-progress dock at bottom:
      - Heading: **"Your journey has begun."**
      - Subcopy: *"Save your progress and keep thinking."*
      - Primary CTA: **"Save progress & continue →"** → pushes `/(auth)/email`.
      - Secondary link: *"Already have an account? Sign in"* → pushes `/(auth)/email`.
- **Existing Files Modified:** `apps/mobile/app/(main)/home.tsx` (refactored cleanly to use `<JourneyMapCanvas />`).
- **New Files Created:** `src/components/JourneyMapCanvas.tsx`, `app/welcome/spark.tsx`, `app/welcome/preview.tsx`.
- **Acceptance Criteria & Testing Procedure:**
  - Works 100% unauthenticated; refreshing or reopening the app after completing Signal restores `/welcome/preview` without losing the guest's Stage 1 completion.
  - Zero unvalidated scientific claims or fabricated IQ/improvement percentages appear anywhere on screen.
- **Estimated Effort:** ~2 hours.
- **Definition of Done / Checklist:** Achievement + Map Preview verified + `home.tsx` regression-checked + `tsc --noEmit` green.

---

### Phase 8 — Authentication Routing & Idempotent Guest Progress Synchronisation
- **Objective:** Seamlessly connect the Guest Journey Preview into our existing Resend passwordless magic-code flow, synchronize the pending guest Signal result idempotently and securely to PostgreSQL, and remove the mandatory 4-question diagnostic blocker while preserving all existing accounts and Stripe entitlements.
- **Dependencies & Prerequisites:** Phase 7 complete.
- **Concrete Implementation Tasks:**
  - [ ] Add `POST /progress/sync-guest` to `apps/api/app/routers/progress.py` (and `GuestSyncPayload` / `GuestSyncResponse` to `apps/api/app/schemas/progress.py`):
    - Authenticated (`Depends(get_current_user)`).
    - Validates `attempt_id` (UUID), `exercise_id == "signal"`, `6 <= rounds_total <= 8`, `0 <= rounds_correct <= rounds_total`, and plausible `duration_ms` (`1500 <= duration_ms <= 600000`).
    - Server computes authoritative `score` and `points_earned` (never trusts client-supplied XP!).
    - **Strict Idempotency & Existing-Account Safety (Zero DB schema migration required):** Checks whether `StageAttempt` with `user_id == current_user.id` and `stage_number == 1` already exists:
      - If **not present**: inserts `StageAttempt(stage_number=1, score=score, points_earned=points_earned)`, increments `current_user.clarity_points += points_earned`, sets `streak_days = max(1, current_user.streak_days)`, commits, and returns `{ synced: true, applied: true, points_awarded: points_earned }`.
      - If **already present** (duplicate retry OR existing user who already completed Stage 1): makes **zero mutations** (no duplicate row, no duplicate XP, preserves existing best score & `is_lifetime_pro`), and returns `{ synced: true, applied: false, points_awarded: 0 }`.
  - [ ] Add `syncGuestSignalApi` in `apps/mobile/src/api/client.ts` and `syncPendingGuestResult()` in `onboardingStore.ts` / `authStore.ts`:
    - Invoked automatically right after `submitEmail` (returning verified user) or `verifyCode` (first-time magic code user), **and** retried safely on app hydration whenever `user && pendingGuestResult && !guestResultSynced`.
    - Only sets `guestResultSynced = true` after the backend confirms `200 OK` (if network drops post-login, pending result stays preserved in `AsyncStorage` and auto-syncs on next focus/Timeline load!).
  - [ ] Update post-auth navigation guards in `app/index.tsx`, `app/(auth)/email.tsx`, `app/(auth)/verify.tsx`, and `app/(main)/home.tsx`:
    - Route authenticated users directly to `/(main)/home` (removing the forced `/(onboarding)/diagnostic` redirect gate so first-time users land right on their live Journey Map with Stage 1 completed and Stage 2 ready to play!).
    - Surface an optional, non-blocking *"Personalize your baseline"* link in `app/(main)/stats.tsx` for users who want to take the 4-question diagnostic later.
- **Existing Files Modified:** `apps/api/app/schemas/progress.py`, `apps/api/app/routers/progress.py`, `apps/mobile/src/api/client.ts`, `apps/mobile/src/store/authStore.ts`, `apps/mobile/src/store/onboardingStore.ts`, `apps/mobile/app/index.tsx`, `apps/mobile/app/(auth)/email.tsx`, `apps/mobile/app/(auth)/verify.tsx`, `apps/mobile/app/(main)/home.tsx`, `apps/mobile/app/(main)/stats.tsx`.
- **Acceptance Criteria & Testing Procedure:**
  - Brand-new email: Awakening → Signal (`+120 XP`) → Spark → Preview → Email + 6-digit Magic Code → lands on `/(main)/home` with **exactly `120 XP`**, Stage 1 completed, Stage 2 active.
  - Existing verified email (already completed Stages 1–3 & paid Lifetime Pro): Guest plays Signal → signs into existing email → skips OTP → lands on `/(main)/home` with **existing XP, Stages 1–5 progress, and `is_lifetime_pro = true` 100% preserved** and **zero duplicate Stage 1 XP**!
  - Network failure during sync: pending guest result is retained in `AsyncStorage` and syncs cleanly on retry without duplicating XP.
- **Estimated Effort:** ~2 hours.
- **Definition of Done / Checklist:** Backend & mobile guest sync verified across new, returning, and offline-retry scenarios.

---

### Phase 9 — Motion Polish, Accessibility, Audio Calibration & Regression Testing
- **Objective:** Fine-tune spring physics, audio gain balance, reduced-motion paths, small-screen responsiveness, Web autoplay unlocking, and run full regression checks across Auth, Progression, Stats, and Stripe Checkout.
- **Dependencies & Prerequisites:** Phases 1–8 complete.
- **Concrete Implementation Tasks:**
  - [ ] Audit every transition against Section 20's Visual Quality Bar (verify zero white flashes, zero sprite anchor pop, smooth 60 FPS doodle & neural animations, comfortable reading hold times).
  - [ ] Verify responsive layout across compact (`360×640`), standard (`390×844`), large (`430×932`), and Web viewports (no clipped headings or CTA buttons).
  - [ ] Verify `useReducedMotion()` flow end-to-end and keyboard/accessibility labels on Web & Native.
  - [ ] Run automated checks:
    - `python3 -m py_compile` across all `apps/api/app/**/*.py`
    - `npm --prefix apps/mobile run typecheck` (`tsc --noEmit`)
    - Unit tests for `signalGenerator`, `neuralGraph` BFS ordering, `onboardingStore` state machine transitions, and FastAPI `/progress/sync-guest` idempotency & validation.
    - Expo Web production bundle verification (`npx expo export -p web`).
  - [ ] Regression-test existing features: Stage 2–5 exercises, Check-In Streak Calendar, Weekly XP Chart, and \$29 Stripe Test Checkout auto-return.
- **Estimated Effort:** ~2 hours.
- **Definition of Done / Checklist:** All automated checks green, web export builds cleanly, regression matrix verified.

---

### Phase 10 — Final Review, Documentation & 8x Submission Readiness
- **Objective:** Update project documentation, document developer reset instructions for the 8x Loom recording, record final verification results in this plan, and prepare branch review without merging or deploying until explicitly approved.
- **Dependencies & Prerequisites:** Phase 9 complete.
- **Concrete Implementation Tasks:**
  - [ ] Update `README.md` & `docs/BLUEPRINT.md` to reflect The Awakening + guest-first Signal onboarding flow and developer reset instructions.
  - [ ] Update Section K of `docs/implementation-plans/AWAKENING_IMPLEMENTATION_PLAN.md` with final verification logs, known limitations, and manual physical-device checklist for the 8x Loom walkthrough.
  - [ ] Present complete branch diff summary and await explicit user approval before any commit/push/merge/deploy.
- **Estimated Effort:** ~1 hour.
- **Definition of Done / Checklist:** Documentation up to date, working tree clean and verified, ready for user sign-off.

---

## G. Navigation & Persistence State Machine

### 1. Versioned Local Storage Keys (`AsyncStorage` + `SecureStore`)
| Key | Storage Engine | Type | Purpose |
|---|---|---|---|
| `rewire_access_token` | `SecureStore` (`localStorage` on Web) | `string \| null` | Existing authenticated JWT session |
| `rewire:intro_completed:v1` | `AsyncStorage` | `'true' \| null` | Set **only** when user presses **Start thinking →** or **Skip** |
| `rewire:guest_signal_result:v1` | `AsyncStorage` | `JSON (GuestSignalResult) \| null` | Stores completed guest Signal attempt locally |
| `rewire:guest_result_synced:v1` | `AsyncStorage` | `'true' \| null` | Marks pending guest result as confirmed synced with backend |
| `rewire:sound_muted:v1` | `AsyncStorage` | `'true' \| 'false'` | Persists user's discreet audio mute preference |

### 2. Deterministic Launch & Routing Flowchart

```mermaid
flowchart TD
    Boot["App Launch (_layout.tsx)"] --> Hydrate["Hydrate Fonts + AuthStore + OnboardingStore"]
    Hydrate --> HasAuth{"Authenticated User\n(valid JWT)?"}

    HasAuth -- "Yes" --> PendingSync{"Unsynced Guest Result\nin AsyncStorage?"}
    PendingSync -- "Yes" --> RunSync["POST /progress/sync-guest\n(Idempotent, Non-Blocking Retry)"]
    RunSync --> MainHome["/(main)/home\n(Live Journey Map & Pro Entitlements)"]
    PendingSync -- "No" --> MainHome

    HasAuth -- "No (Guest)" --> IntroDone{"rewire:intro_completed:v1\n== true?"}
    IntroDone -- "No (Fresh or Interrupted Intro)" --> Awakening["app/index.tsx\nPlay 11s Awakening Cinematic"]
    Awakening -- "Press 'Start thinking' or 'Skip'\n(Sets intro_completed:v1 = true)" --> SignalGame["/welcome/signal\nPlay 7-Round Signal Game"]

    IntroDone -- "Yes" --> HasGuestResult{"rewire:guest_signal_result:v1\nexists?"}
    HasGuestResult -- "No (Interrupted Guest Game)" --> SignalGame
    HasGuestResult -- "Yes (Completed Guest Game)" --> MapPreview["/welcome/preview\nGuest Journey Map Preview"]

    SignalGame -- "Completes 7 Rounds\n(Saves guest_signal_result:v1)" --> Spark["/welcome/spark\nFirst Achievement ('Your first spark')"]
    Spark -- "Tap 'See your journey'" --> MapPreview
    MapPreview -- "Tap 'Save progress' / 'Sign in'" --> AuthEmail["/(auth)/email -> /(auth)/verify"]
    AuthEmail -- "Auth Succeeds" --> RunSync
```

### 3. Expected Behaviour Matrix Across All 12 Scenarios
1. **Fresh launch:** `intro_completed` is null and `user` is null → plays **The Awakening** automatically at `app/index.tsx`.
2. **Returning authenticated launch (free or paid):** `user` hydrated from JWT → routes directly to `/(main)/home` with zero cinematic replay and zero route flicker.
3. **Skipped cinematic:** Tapping `Skip` stops audio, sets `rewire:intro_completed:v1 = 'true'`, and `router.replace('/welcome/signal')` prevents back-navigation into the intro.
4. **Interrupted cinematic (closed before CTA/Skip):** `rewire:intro_completed:v1` was not yet set → cinematic replays cleanly on next launch.
5. **Interrupted guest exercise:** `intro_completed == 'true'` and `guest_signal_result == null` → opens `/welcome/signal` directly without replaying the cinematic.
6. **Completed guest exercise, account not yet created:** `intro_completed == 'true'` and `guest_signal_result != null` → restores `/welcome/preview` showing completed Stage 1 on the winding map with **"Save progress & continue →"**.
7. **Pending authentication:** User navigates `/welcome/preview` → `/(auth)/email` → `/(auth)/verify`; back navigation returns safely to `/welcome/preview` without losing the guest result.
8. **Successful authentication (new account):** Magic code verified → `POST /progress/sync-guest` imports Stage 1 attempt + awards authoritative XP → marks `guest_result_synced:v1 = 'true'` → navigates `router.replace('/(main)/home')`.
9. **Failed guest synchronisation (network drop right after auth):** `guest_signal_result:v1` is **not** cleared and `guest_result_synced:v1` stays null; user still enters `/(main)/home` and `useFocusEffect` / hydration retries `POST /progress/sync-guest` idempotently on next connection.
10. **Existing authenticated user (signing in after guest play):** `POST /progress/sync-guest` detects existing Stage 1 completion (if already played) and skips duplicate XP/attempt insertion while marking local sync complete; if the existing account had 0 Stage-1 attempts, imports Stage 1 cleanly.
11. **Existing paid user (`is_lifetime_pro == true`):** Backend remains sole authority for `is_lifetime_pro`; signing in preserves Lifetime Pro badge and unlocked Stages 4–5 untouched.
12. **Developer reset (`__DEV__` only):** Tapping *"Replay Awakening (Dev)"* in Stats clears `AsyncStorage` onboarding keys + signs out if desired + `router.replace('/')` to replay the full 0–60s first-launch arc for the 8x Loom video.

---

## H. Guest Result & Backend Integration Strategy

### 1. Local Guest Result Schema (`rewire:guest_signal_result:v1`)
```typescript
export interface GuestSignalResult {
  schemaVersion: 1;
  attemptId: string;          // Crypto/UUIDv4 generated on completion
  exerciseId: 'signal';
  exerciseVersion: 1;
  mode: 'color' | 'symbol';   // Tracks standard vs colour-blind accessible mode
  roundsTotal: number;        // 7
  roundsCorrect: number;      // 0..7
  accuracyPct: number;        // Math.round((roundsCorrect / roundsTotal) * 100)
  durationMs: number;         // Active gameplay elapsed ms
  completed: true;
  provisionalXp: number;      // Matches server formula: max(40, round(120 * (0.5 + 0.5 * accuracyPct/100)))
  completedAt: string;        // ISO-8601 UTC timestamp
}
```

### 2. Backend Contract (`POST /progress/sync-guest`)
- **Why a dedicated endpoint instead of calling `POST /progress/stages/1/complete` directly:**
  `POST /progress/stages/{id}/complete` intentionally allows authenticated users to **replay** stages for practice XP, whereas importing a pre-auth guest session must be **strictly once-per-account idempotent** and validate raw round counts & human duration bounds.
- **Request Payload (`GuestSyncPayload`):**
  ```json
  {
    "attempt_id": "d290f1ee-6c54-4b01-90e6-d701748f0851",
    "exercise_id": "signal",
    "exercise_version": 1,
    "rounds_total": 7,
    "rounds_correct": 6,
    "duration_ms": 17420
  }
  ```
- **Server-Side Security & Validation Rules:**
  1. Requires valid `Bearer` JWT (`Depends(get_current_user)`).
  2. Rejects `exercise_id != "signal"`, `rounds_total` outside `[6, 8]`, `rounds_correct` outside `[0, rounds_total]`, or `duration_ms < rounds_total * 250` (blocks automated/impossible sub-1.75s completions).
  3. Recomputes `score = round((rounds_correct / rounds_total) * 100)` and `points_earned = max(40, round(120 * (0.5 + 0.5 * (score / 100))))` on the server — **client `provisionalXp` is never sent or trusted**.
  4. **Zero-Migration Idempotency Check:** Executes `SELECT id FROM stage_attempts WHERE user_id = :uid AND stage_number = 1 LIMIT 1` inside the transaction:
     - If a Stage 1 attempt already exists, returns `{ "synced": true, "applied": false, "points_awarded": 0 }` with **zero** DB writes.
     - Otherwise inserts one `StageAttempt(stage_number=1, ...)`, updates `clarity_points` & `streak_days`, commits, and returns `{ "synced": true, "applied": true, "points_awarded": points_earned }`.
- **Database Schema Impact:** **Zero Alembic migrations required.** All 5 existing PostgreSQL tables (`users`, `magic_codes`, `diagnostic_profiles`, `stage_attempts`, `payments`) remain 100% compatible with zero rollback risk.

---

## I. Testing Strategy

| Category | Scope & Scenarios | Execution Mode |
|---|---|---|
| **Static & Type Safety** | `npm --prefix apps/mobile run typecheck` (`tsc --noEmit`, TS 6.0 strict) + `python3 -m py_compile` on all FastAPI modules. | **Automated (CLI)** |
| **Pure Logic Unit Tests** | `signalGenerator.ts` (conflict invariant, max-2 streak rule, symbol mode mapping); `neuralGraph.ts` (connected graph, monotonic BFS arrival times `8.0s..9.75s`); `POSE_NORMALIZATION` bounds. | **Automated (Node/TS test script)** |
| **Backend Integration Tests** | `POST /progress/sync-guest`: (1) first sync awards exact server XP; (2) repeated sync with same/new `attempt_id` awards `0` duplicate XP; (3) existing account with Stage 1 + `is_lifetime_pro` preserves all data; (4) invalid bounds (`rounds_correct > rounds_total`, `duration_ms = 50`) rejected with `422`. | **Automated (FastAPI / Python)** |
| **Web Build Verification** | `npx expo export -p web` verifying static bundle succeeds and browser autoplay restriction falls back silently without blocking the 11s timeline. | **Automated Build + Browser Inspection** |
| **Visual & Motion QA** | Scene A right-to-left soft wipe; Scene B doodle exclusion zone & `4.0s` auto left swipe; Scene C `idle → crouch → jump` anchor continuity (zero pop/box); Scene D pink BFS wave + CTA spring. | **Manual Visual / Device & Web** |
| **Audio & Haptics QA** | Sync accuracy of all 10 MP3 cues; `wordmark_sweep.mp3` audible onset at `0.8s`; `noodle_fall.mp3` fade into `natural_ignite.mp3` at `8.0s`; Mute persistence; backgrounding pause; tactile haptics. | **Physical iOS/Android Device (Expo Go)** |
| **Accessibility & Responsive QA** | System `Reduce Motion` ON path; Signal **Symbol Mode** (non-colour playability); `360×640` small viewport vs `430×932` large viewport; WCAG AA text contrast. | **Manual Device + Chrome DevTools Responsive** |
| **End-to-End Regression** | First-time magic code (Resend), returning passwordless login, Stages 2–5 gameplay, Check-In Calendar & Weekly XP chart, and \$29 Stripe Test Checkout (`4242...`) 302 auto-return. | **Manual End-to-End (Expo Go + FastAPI + Postgres)** |

---

## J. Risks, Blockers & Open Decisions

### 1. Major Technical Risks & Mitigations
1. **Sprite Pose-Switch Shift / Android Decode Flicker:**
   - *Finding:* `noodle_crouch.png`'s feet sit `4.9%` higher on the `1254×1254` canvas than `noodle-idle-transaprent.png`, and each decoded `1254×1254` RGBA bitmap uses `6.3 MB` RAM.
   - *Mitigation:* Pre-mount active pose layers (`opacity` toggle instead of `source` swap), apply exact `POSE_NORMALIZATION` `(scale, offsetX, offsetY)` constants measured in Section C, and optionally downscale the 4 sprites cleanly to `640×640` RGBA PNGs (`1.6 MB` RAM each — still >2.5x retina density for a `220dp` character!).
2. **Audio Masking & Leading Silence (`wordmark_sweep.mp3` & `noodle_fall.mp3` → `natural_ignite.mp3`):**
   - *Finding:* `wordmark_sweep.mp3` has `369ms` leading silence and `-17.4 dB` peak; `noodle_fall.mp3` (`-13.4 dB` mean, `2.67s`) overlaps `natural_ignite.mp3` (`-30.9 dB` mean, `192ms` leading silence) at `8.0s`.
   - *Mitigation:* Pre-seek/trim `wordmark_sweep.mp3` (`0.34s`, gain `0.75`), trigger `natural_ignite.mp3` at `7.82s` (gain `0.90`), and attenuate `noodle_fall.mp3` to `0.24` with a `250ms` fade-out at `7.85s`.
3. **Browser Autoplay Restriction on Expo Web:**
   - *Finding:* Chrome/Safari block `Audio.play()` prior to the first pointer/key event.
   - *Mitigation:* `soundController` wraps every `play()` in a non-throwing promise handler; if blocked, the 11s visual choreography proceeds uninterrupted, and the first user tap (`Mute` unmute or `Start thinking →`) unlocks audio immediately for `button_tap.mp3`, Signal, and `exercise_complete.mp3`.
4. **Yellow Ink Contrast in Signal Game:**
   - *Finding:* Pure Mustard (`#E5B94B`) text on `#FAF7EF` Warm Surface has ~`1.9:1` contrast (flagged in `docs/BRAND_DESIGN_SYSTEM.md` Section 14: *"Do not use mustard yellow as small body text against cream"*).
   - *Mitigation:* Display the Signal stimulus word inside a crisp high-contrast editorial frame (`#171717` Ink dark slate pill or deepened `#B88414` Warm Gold ink for large `44px` bold stimulus text + **Symbol Mode** toggle) so all three ink colours remain unmistakably legible while staying true to the Bauhaus palette.

### 2. Product & Architecture Decisions Requiring Your Approval
Before Phase 1 begins, please confirm (or adjust) these **4 recommended defaults**:

1. **Decision 1 — Signal's Role on the Journey Map (Recommended: Option 1A — Signal becomes Stage 1):**
   - **Recommended:** Signal replaces Stage 1's passage-based multiple-choice cards as the **Stage 1 ("Signal — Stroop Interference", Focus & Signal pillar, 120 XP)** workout. When a guest finishes Signal, Stage 1 is already completed with stars on the Journey Map Preview, Stages 2 & 3 remain free, and the **\$29 Lifetime Pro paywall still triggers right after Stage 3** with zero database schema changes.
   - *(Alternative 1B: Make Signal a separate "Prologue / Stage 0" node before Stage 1.)*
2. **Decision 2 — Existing 4-Question Diagnostic Placement (Recommended: Make Optional, Never Block First-Time Flow):**
   - **Recommended:** Remove the mandatory `has_completed_diagnostic` redirect gate after sign-in so users go straight from Guest Map Preview → Email/Magic Code → Live Journey Map (`/(main)/home`) with Stage 1 completed and Stage 2 unlocked. Keep the 4-question diagnostic accessible as an optional *"Personalize Baseline"* card in the **Stats** tab.
3. **Decision 3 — Asset Preparation in Phase 1 (Recommended: Normalize Filenames + Downscale to `640×640` Lossless RGBA + Trim `340ms` Leading Silence on `wordmark_sweep.mp3`):**
   - **Recommended:** Rename the 4 PNGs to `noodle-idle.png`, `noodle-crouch.png`, `noodle-jump.png`, `noodle-celebrate.png` (preserving `noodle.jpg`), remove `noodle-idle-transaprent.png:Zone.Identifier`, resize the `1254×1254` PNGs cleanly to `640×640` RGBA (cutting GPU texture memory by 74% with zero visible quality loss at mobile screen sizes), and trim the `340ms` leading silence on `wordmark_sweep.mp3` using `ffmpeg`.
4. **Decision 4 — Grounded Copy Alignment (Confirm Authoritative Copy):**
   - Confirm Scene C uses **"AI had its turn." / "Now it’s yours."** (from today's spec, superseding `"Hey, thinker."` in `docs/implementation-plans/prompts/initial-scene.md`), and confirm replacing any ungrounded `"+X% sharper"` copy on the new Achievement / Preview screens with grounded performance metrics (Accuracy %, Earned XP, Focus Pillar Activated, Stages Completed).

---

## K. Implementation Progress Tracker

| Phase | Description | Status | Dependencies | Verification |
|---|---|---|---|---|
| **Phase 0** | Repository audit, asset binary/audio analysis & master implementation plan | **Completed** | Repo access | Verified via `git`, `ffprobe`, `ffmpeg`, RGBA audit & code inspection (2026-12-14) |
| **Phase 1** | Branch setup, sprite/audio prep, SDK 58 packages & timeline/audio/storage foundation | **Completed** | Plan approval | `tsc --noEmit` (0 errors), normalized `640×640` RGBA PNGs, trimmed `wordmark_sweep.mp3` |
| **Phase 2** | Cinematic Scenes A (The Silence) & B (The Wandering Mind + 30 SVG doodles) | **Completed** | Phase 1 | `tsc --noEmit` (0 errors), soft-edge wipe & Halton exclusion zone verified in code |
| **Phase 3** | Cinematic Scene C (Meet Noodle — spring pop, dialogue, crouch, jump, fall) | **Completed** | Phase 1 | `tsc --noEmit` (0 errors), `POSE_NORMALIZATION` & pre-mounted sprite layers |
| **Phase 4** | Cinematic Scene D (BFS pink Neural Ignition + spring CTA + idle pulses) | **Completed** | Phase 1 | `tsc --noEmit` (0 errors), 24-node/36-edge BFS graph + worklet Bezier pulses |
| **Phase 5** | Complete 11s cinematic integration, Skip/Mute/AppState, first-launch persistence & Dev Reset | **Completed** | Phases 1–4 | `tsc --noEmit` (0 errors) + `npx expo export -p web` (2,833 modules) passed |
| **Phase 6** | Signal Stroop cognitive game (guest-playable + Stage 1 + Symbol accessible mode) | **Completed** | Phase 5 | `tsc --noEmit` (0 errors), `py_compile` (`progress.py`), Ink & Symbol modes |
| **Phase 7** | First Achievement ("Your first spark") & Guest Winding Journey Map Preview | **Completed** | Phase 6 | `tsc --noEmit` (0 errors), celebrating Noodle, dynamic active-stage Noodle map |
| **Phase 8** | Auth integration & idempotent `POST /progress/sync-guest` backend synchronisation | **Completed** | Phase 7 | 4 automated FastAPI `sync-guest` tests, `tsc --noEmit` (0 errors), Web bundle (`2,840` modules) |
| **Phase 9** | Motion/audio polish, accessibility, responsive QA & full regression suite | **Not Started** | Phase 8 | `tsc --noEmit`, `py_compile`, `expo export -p web`, Stripe regression |
| **Phase 10** | Documentation updates, Loom walkthrough reset guide & final branch review | **Not Started** | Phase 9 | Final working tree audit & user sign-off |

### Decision & Progress Log
- **2026-12-14 (Phase 0):** Completed full non-destructive audit of `~/rewire` on branch `exercises` (`a68f0e5`). Verified all 4 transparent Noodle PNGs (`1254×1254` RGBA, sampled pink `#FA6394`, documented per-pose foot/brain offsets) and all 10 MP3s (`48 kHz` stereo, identified `369ms` leading silence on `wordmark_sweep.mp3` and loudness gap between `noodle_fall.mp3` and `natural_ignite.mp3`). Verified `expo-audio@~58.0.12`, `expo-haptics@~58.0.8`, and `@react-native-async-storage/async-storage@2.2.0` are bundled in Expo Go SDK 58. Created `docs/implementation-plans/AWAKENING_IMPLEMENTATION_PLAN.md`. Awaiting user approval before Phase 1.
- **2026-12-14 (Milestone 1 — Phases 1–5):** Completed Milestone 1 on local branch `feat/awakening-onboarding`:
  - Phase 1 (`4336512`): Cleaned `:Zone.Identifier`, normalized & resized Noodle sprites to `640×640` RGBA (`noodle-{idle,crouch,jump,celebrate}.png`), trimmed `340ms` leading silence from `wordmark_sweep.mp3`, installed `expo-audio`, `expo-haptics`, `@react-native-async-storage/async-storage`, added `colors.neural` tokens, `soundController.ts`, `haptics.ts`, `onboardingStore.ts`, `useAwakeningTimeline.ts`, `useIntroAudio.ts`, `AwakeningControls.tsx`.
  - Phase 2 (`d985b8e`): Built `WordmarkScene.tsx` (right-to-left soft-edge ink dissolve), `FloatingDoodles.tsx` (30 Halton-seeded SVG doodles with headline exclusion zone), and `ThoughtScene.tsx` (staggered editorial copy + `4.0s` leftward auto-swipe).
  - Phase 3 (`9952e8f`): Built `AnimatedNoodle.tsx` (pre-mounted UI-thread sprite switcher with `POSE_NORMALIZATION`) and `NoodleScene.tsx` (spring bounce, `"AI had its turn. Now it's yours."`, crouch anticipation, jump apex, gravity fall exit).
  - Phase 4 (`2c486af`): Built `neuralGraph.ts` (24-node / 36-edge BFS causal graph) and `NeuralNetwork.tsx` + `NeuralScene.tsx` (Bezier travelling pulses, `#C8C2B6` → `#FA6394` neuron ignition, idle breathing, spring CTA dock).
  - Phase 5: Integrated `AwakeningSequence.tsx`, `app/_layout.tsx` dual-store hydration, `app/index.tsx` deterministic routing (`?reset_intro=1` in `__DEV__`), `app/welcome/{_layout,signal}.tsx` Milestone 1 landing stub, and `__DEV__` replay control in `app/(main)/stats.tsx`. Installed missing `react-native-worklets` peer required by Reanimated 4 on Web. Verified `npm --prefix apps/mobile run typecheck` (`tsc --noEmit`: 0 errors) and `npx expo export -p web` (2,833 modules, 42 assets, 18 web bundles). Remaining: physical-device visual/audio sync check in Expo Go before Milestone 2.
- **2026-12-14 (Milestone 1 Copy & Timing Polish):** Extended reading hold times (+1.3s in Scene B, +1.6s in Scene C; total sequence 13.0s / 9.3s reduced motion) and refined Scene C & D copy to warm, pro-thinking phrasing (*"Let's give AI a quick break / and flex those brain muscles."* and *"Train your thinking muscles independently."*).
- **2026-12-14 (Scene B Layout & Scene D Cortical Brain Refinement):** Refined Scene B to balanced centered 3-line editorial copy (*"Ever feel like you're not / using your brain enough / ever since AI?"*). Replaced the geometric node-and-edge network with a handcrafted superior-view anatomical human brain (`corticalBrainPaths.ts` + `CorticalBrain.tsx`, 32 asymmetric left/right hemisphere Bézier cortical folds, `strokeDashoffset` reveal, travelling `#FF3B7F` electrical signal dashes & beads, and calm post-awakening idle breathing) visually verified via SVG-to-PNG preview, and removed the bordered box around the `NeuralScene.tsx` CTA so it sits directly on Warm Cream. Verified `tsc --noEmit` (0 errors) and `npx expo export -p web` (2,833 modules).
- **2026-12-14 (Milestone 2 — Phases 6–8):** Completed Milestone 2 on local branch `feat/awakening-onboarding` with the user-confirmed post-auth diagnostic-to-map flow (Decision 2 adjusted per user request: retain the 4-question diagnostic after email/magic-code verification before landing on `/(main)/home`, with Stage 1 completed and Noodle standing beside active Stage 2):
  - Phase 6 (`1cd39ad`): Built `src/features/games/signal/` (`types.ts`, `signalGenerator.ts`, `SignalColorBlindToggle.tsx`, `SignalGame.tsx`) for the 7-round Stroop game with accessible Symbol Mode, replaced `app/welcome/signal.tsx` stub with live offline guest play, and wired Stage 1 in `app/exercise/[stageId].tsx` + `STAGE_CATALOG[0]` in `apps/api/app/routers/progress.py`.
  - Phase 7 (`2a6d514`): Extracted shared `src/components/JourneyMapCanvas.tsx` with dynamic Noodle positioning beside the active stage (`home.tsx` refactored to reuse it), built `app/welcome/spark.tsx` (celebrating Noodle, grounded accuracy/time/provisional XP, Focus & Signal pillar activation), and built `app/welcome/preview.tsx` (static 5-stage guest preview showing Stage 1 done with stars and Noodle at Stage 2).
  - Phase 8: Added `GuestSyncPayload`/`GuestSyncResponse` and idempotent `POST /progress/sync-guest` to FastAPI (`apps/api/app/schemas/progress.py`, `apps/api/app/routers/progress.py`), added `syncPendingGuestResult` / `clearSyncedGuestResult` (`onboardingStore.ts`), merged guest sync into `hydrate` / `submitEmail` / `verifyCode` (`authStore.ts`) + auto-heal in `home.tsx`, updated `index.tsx`, `email.tsx`, `verify.tsx`, and `baseline.tsx`. Verified via `py_compile`, 4 automated FastAPI `ASGITransport` scenarios for `/progress/sync-guest` (422 bounds, initial import = `112 XP`, duplicate retry = `0` writes, existing Lifetime Pro preservation), `tsc --noEmit` (0 errors), and `npx expo export -p web` (`2,840` modules, `42` assets, `20` web bundles). Remaining: physical Expo Go end-to-end QA and Milestone 3 (Phases 9–10).
