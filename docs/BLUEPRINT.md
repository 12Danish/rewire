# rewire. — Master Product & Engineering Blueprint

> **Mission:** Build a polished, production-grade proof-of-concept mobile app (**rewire.**) for the **8x** assignment that wins on both core judging criteria:
> 1. **A clear, polished user experience** — value within the first 60 seconds, zero instructions required.
> 2. **A clear path to money** — consumer-psychology-driven monetization built directly into the flow, backed by a working **Stripe Checkout (Test Mode)** flow.

---

## 1. Product Thesis

- **The Problem:** People increasingly outsource every thought, email, outline, and decision to AI—experiencing cognitive atrophy ("AI brain fog") and losing confidence in their own independent reasoning.
- **The Solution:** **rewire.** is a cognitive fitness app (*"The art of thinking"*) combining short, escalating analytical/creative exercises with a Duolingo-inspired stage timeline, measurable mental clarity progression, and **Noodle**—our retro ink-and-cobalt brain mascot—cheering you on.
- **Monetization Model:** *"Pay once. Think for life."* — **\$29 one-time lifetime unlock** (no subscription fatigue) triggered right after Stage 3 using endowed progress and habit-frequency framing (*2 free workouts/week for maintenance vs. 1 workout/day for real neuroplastic rewiring*).

---

## 2. Locked Product Decisions

| Area | Decision |
|---|---|
| **Visual Identity** | **Contemporary Bauhaus Editorial + Noodle & Editorial Cartoons.** Flat Bauhaus geometry (`#F5F0E6` Cream, `#171717` Ink, `#243BC5` Cobalt, `#E5B94B` Mustard, `#D94A38` Vermilion, `#E5DFD2` Stone) paired with **Noodle** and expressive retro-ink cartoon moments throughout onboarding, coaching, celebrations, and paywall screens. |
| **Authentication** | **Passwordless Email with First-Time Magic Code (6-digit OTP).** Verified once on signup; afterwards, a persistent JWT token stored in `expo-secure-store` (native) / storage adapter (web) keeps the user signed in seamlessly with zero repeat friction. |
| **Monetization & Checkout** | **\$29 One-Time Lifetime Unlock** via **Stripe Checkout (Test Mode)** (`stripe.checkout.Session` hosted by FastAPI) so 8x evaluators can complete a real test purchase end-to-end and immediately unlock Stages 4+. |
| **Stack** | **Monorepo:** React Native + Expo (Expo Router, TypeScript, Reanimated 3, `react-native-svg`) + **FastAPI** (Python 3.12, async SQLAlchemy 2.0, Pydantic v2) + **PostgreSQL 16**. |
| **Build Order** | **Shell & Loop First → 3 Exercises Second.** Build the full brand system, kinetic intro, onboarding, magic-code auth, Duolingo-style stage path, and Stripe paywall first (with clean stage-completion hooks), then craft the 3 escalating cognitive exercises. |

---

## 3. React / Next.js → React Native (Expo) Mental Model

Since you build professionally in React & Next.js, here is how every concept translates cleanly to Expo:

| Next.js / Web | React Native / Expo | Cross-Platform Portability Rule (iOS + Android + Web) |
|---|---|---|
| `app/` (App Router) | `app/` (**Expo Router**) | File-based routing (`_layout.tsx`, `(onboarding)/`, `(main)/`, `exercise/[id].tsx`, `paywall.tsx`) runs identically on iOS, Android Studio emulator, and Web. |
| `<div>`, `<p>`, `<button>` | `<View>`, `<Text>`, `<Pressable>` | Every piece of text must sit inside `<Text>`. `<View>` defaults to `flexDirection: 'column'`. |
| CSS Modules / Tailwind | `StyleSheet.create()` + `src/theme/tokens.ts` | Centralized design tokens (`colors`, `typography`, `spacing`, `radius`) consumed by reusable primitives (`Wordmark`, `AppText`, `Button`, `Surface`, `ProgressBar`). |
| `box-shadow` | Flat surfaces + `1px` `#D8D3C8` borders | Eliminates iOS vs. Android shadow inconsistencies while staying 100% faithful to Bauhaus flat design. |
| Framer Motion | **Reanimated 3** + `react-native-svg` | Runs on the **native UI thread at 60–120 fps** (`useSharedValue`, `useAnimatedStyle`, `useAnimatedProps`). |
| `localStorage` / Cookies | `expo-secure-store` (native) + web fallback | Securely persists the post-magic-code JWT session on iOS Keychain & Android Keystore. |
| `100vh` / Viewport | `react-native-safe-area-context` | Prevents notch, Dynamic Island, and Android gesture-bar clipping automatically. |

> **Bonus for 8x Reviewers:** Expo Router + `react-native-svg` + Reanimated also compiles to a **live mobile-framed Web build** (`expo export -p web`) alongside the native Android/iOS Expo build. Evaluators can test immediately in their browser *or* scan an Expo link on their phone.

---

## 4. End-to-End User Journey & Consumer Psychology

```text
[1. Kinetic Cold Open (8s)]
   "Use AI to do all your thinking? You're not alone."
   → Animated geometric neural pathways light up in Cobalt, Mustard & Vermilion
   → Noodle peeks in → Bold editorial "rewire." hero ("Rewire your mind")
         │
         ▼
[2. Passwordless Email + First-Time Magic Code]
   → Enter email → Receive 6-digit magic code (first time only)
   → Account + persistent JWT session created in PostgreSQL
         │
         ▼
[3. 4-Question Cognitive Diagnostic]
   → Fast single-tap questions on AI reliance, blank-page friction & rusty skills
   → Noodle reveals personalized "Independent Clarity Baseline" card
         │
         ▼
[4. Duolingo-Style Bauhaus Timeline (Home)]
   → Vertical geometric path: Stage 1 → Stage 2 → Stage 3 → [Lifetime Vault 4+]
   → Top bar: Clarity Points (XP), Streak, & Weekly Quota (2/2 free workouts/week)
         │
         ▼
[5. Post-Stage-3 Psychological Inflection & Paywall]
   → Endowed Progress reveal: "+24% Independent Thinking Score across 3 stages"
   → Loss Aversion + Habit Framing (with Noodle):
     "2 free exercises/week only maintains. Real rewiring takes 1 a day."
   → Anchor Offer: "$29 — Pay once. Think for life." (All future exercises as AI evolves)
         │
         ▼
[6. Working Stripe Checkout (Test Mode)]
   → FastAPI creates Stripe Checkout Session → Test card completes payment
   → Webhook / confirmation updates PostgreSQL entitlement → Stages 4+ unlock live!
```

---

## 5. Animation & Custom Graphics Architecture

1. **Bauhaus SVG Engine (`react-native-svg` + `react-native-reanimated`):**
   - **Intro Hero Composition:** Overlapping Cobalt (concentric rings), Mustard (parallel logic lines), and Vermilion (creative sine waves) circles on Warm Stone—animated via `strokeDashoffset` progressive line-drawing and deliberate `500–900ms` easing.
   - **Kinetic Cold-Open Brain Circuit:** Geometric nodes & lines connecting and illuminating sequentially to embody *rewiring* thoughts.
   - **Skill Profile & Progress Bars:** Smoothly filling Cobalt tracks on Warm Stone with tabular numerals (`fontVariant: ['tabular-nums']`).
2. **Noodle & Editorial Cartoons:**
   - Noodle asset stored in `apps/mobile/assets/noodle/` (cleanly integrated on `#F5F0E6` Warm Cream with subtle Reanimated idle float/nod micro-animations).
   - Used in diagnostic reveals, stage victory cards, streak nudges, and the post-Stage-3 paywall.
3. **Accessibility:** Respects system `useReducedMotion()` hook automatically.

---

## 6. Monorepo & Backend Architecture

```text
rewire/
├── docs/
│   ├── BLUEPRINT.md                # This master product & engineering blueprint
│   ├── BRAND_DESIGN_SYSTEM.md      # Complete Bauhaus + typography + token spec
│   └── assets/                     # Visual reference & Noodle mascot artwork
├── apps/
│   ├── mobile/                     # Expo (React Native + Expo Router + TypeScript)
│   │   ├── app/                    # File-based screens
│   │   │   ├── _layout.tsx         # Root providers (Fonts, SafeArea, Auth, Query)
│   │   │   ├── index.tsx           # Kinetic cold open → Bauhaus hero
│   │   │   ├── (auth)/             # Email input & first-time 6-digit magic code
│   │   │   ├── (onboarding)/       # 4-question diagnostic & baseline reveal
│   │   │   ├── (main)/             # Duolingo-style stage timeline & profile
│   │   │   ├── exercise/[stageId].tsx  # Distraction-free exercise player
│   │   │   └── paywall.tsx         # Post-Stage-3 psychology paywall + Stripe launch
│   │   └── src/
│   │       ├── theme/              # colors.ts, typography.ts, spacing.ts, tokens.ts
│   │       ├── components/         # Wordmark, AppText, Button, Surface, ProgressBar, Input
│   │       ├── illustrations/      # BauhausHero, NeuralPowerUp, StageIcons, NoodleCoach
│   │       ├── api/                # Typed FastAPI client + auth interceptor
│   │       ├── store/              # Auth, onboarding & progress state (Zustand)
│   │       └── exercises/          # Pluggable exercise definitions (Stages 1, 2, 3)
│   └── api/                        # FastAPI + Async SQLAlchemy 2.0 + PostgreSQL
│       ├── app/
│       │   ├── main.py             # FastAPI app, CORS, lifespan
│       │   ├── core/               # config.py, security.py (JWT + OTP), database.py
│       │   ├── models/             # User, MagicCode, DiagnosticProfile, StageAttempt, Entitlement
│       │   ├── schemas/            # Pydantic v2 request/response schemas
│       │   └── routers/
│       │       ├── auth.py         # POST /auth/request-code, POST /auth/verify-code, GET /auth/me
│       │       ├── onboarding.py   # POST /onboarding/diagnostic
│       │       ├── progress.py     # GET /progress/timeline, POST /progress/stages/{id}/complete
│       │       └── billing.py      # POST /billing/checkout-session, POST /billing/webhook, GET /billing/status
│       └── alembic/                # Schema migrations
├── docker-compose.yml              # PostgreSQL 16 local database
├── .gitignore
└── README.md
```

### Core PostgreSQL Tables

- `users`: `id`, `email` (unique), `is_verified`, `is_lifetime_pro`, `clarity_points`, `streak_days`, `created_at`
- `magic_codes`: `id`, `email`, `code_hash`, `expires_at`, `used_at` (enforces first-time OTP verification)
- `diagnostic_profiles`: `user_id`, `answers_json`, `baseline_score`, `weakest_pillar`, `created_at`
- `stage_attempts`: `id`, `user_id`, `stage_number` (1..3+), `score`, `points_earned`, `duration_ms`, `completed_at`
- `payments`: `id`, `user_id`, `stripe_session_id`, `amount_cents` (`2900`), `status`, `created_at`

---

## 7. Phased Development Roadmap

| Phase | Scope | Deliverable |
|---|---|---|
| **Phase 1** | **Foundation & Design System** | Monorepo scaffold (`apps/mobile` + `apps/api` + `docker-compose.yml`), centralized design tokens, reusable Bauhaus UI primitives (`Wordmark`, `AppText`, `Button`, `Surface`, `Input`, `ProgressBar`), Noodle asset integration, and Postgres schema. |
| **Phase 2** | **Kinetic Intro & First-Time Magic Code Auth** | Animated cold-open sequence → `rewire.` Bauhaus hero → Email + first-time 6-digit magic code flow backed by FastAPI + Postgres (with persistent JWT session). |
| **Phase 3** | **4-Question Diagnostic & Stage Timeline** | Interactive 4-tap diagnostic → Noodle baseline reveal → Duolingo-style vertical geometric path (Stages 1, 2, 3 + locked Vault 4+) with XP, streak, and `2/week free` quota indicator. |
| **Phase 4** | **Psychology Paywall & Working Stripe Checkout** | Post-Stage-3 cognitive gain summary + Noodle nudge + *"Pay once. Think for life."* (\$29) paywall wired to FastAPI Stripe Test Mode checkout + live Lifetime unlock. |
| **Phase 5** | **The 3 Escalating Cognitive Exercises** | Replace stage stubs with 3 deeply engaging, calm, distraction-free exercises:<br>1. **Stage 1 (Focus / Signal):** *Spot the Hollow Reasoning* (detecting subtle AI-style plausible nonsense)<br>2. **Stage 2 (Structured Logic):** *Constraint Deduction Matrix* (multi-step independent deduction)<br>3. **Stage 3 (Creative Synthesis):** *First-Principles Reframe* (real-world scenario trade-off & synthesis) |
| **Phase 6** | **Deploy & 8x Submission Package** | Deploy FastAPI + Postgres, publish Expo build + Web preview, finalize `README.md` founder note (Idea, Journey, Monetisation, First 100 Paying Users), and record the 5–10 min Loom walkthrough. |
