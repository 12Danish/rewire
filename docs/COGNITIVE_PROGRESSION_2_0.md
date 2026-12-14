# Cognitive Progression 2.0: Architecture & Implementation Report

## 1. Codebase Audit Findings

1. **Path vs. Stats streak mismatch (`1d` vs. `2 days`)**:
   - The Path screen previously rendered `user.streak_days` (a stored column that remained stuck at `1` across consecutive check-in days), whereas the Stats endpoint computed check-in streak dynamically from distinct attempt dates (`2 days`).
   - **Resolution**: Added a canonical timezone-aware streak calculator (`app/services/streaks.py`) used uniformly across `/progress/timeline`, `/progress/stages/{stage_number}/complete`, `/progress/sync-guest`, and `/progress/stats`, and synced back onto `users.streak_days` and `authStore`.

2. **Prior Clarity % and pillar scores were not cognitive mastery**:
   - The previous `clarity_score` used a formula (`42 + 8 * completed_stages`) and displayed raw stage-level best percentage scores rather than normalized cognitive proficiency across the 6 dimensions.
   - **Resolution**: Removed the legacy Clarity percentage from the primary Stats overview and replaced the pillars view with a weighted 6-dimension Cognitive Profile backed by versioned exercise metadata, incremental replay protection, and historical snapshots.

3. **Floating grey gear icon in screenshots**:
   - Inspection confirmed the translucent circular gear (`⚙️`) in the top-right corner of the Expo Go screenshots is **Expo Go's built-in Dev Menu overlay**, not an application component (and is absent in standalone production builds).
   - Rewire's own duplicate inline settings gear and `PRO` pill in `JourneyHeader.tsx` have been removed.

---

## 2. Architecture & UI Changes

### Path Screen & Navigation
- **Two primary bottom tabs only**: `Path` and `Stats` (`apps/mobile/app/(main)/_layout.tsx`).
- **Simplified `JourneyHeader.tsx`**: Displays strictly 3 elements for signed-in users (`rewire.` wordmark, canonical flame streak, and compact XP indicator). Guests retain the compact XP pill and `Save` chip.
- **Simplified `ChapterProgressBanner`** (`apps/mobile/app/(main)/home.tsx`): Retains chapter label, chapter title, earned stars out of 15, progress bar, and completed stage count, removing Lifetime Pro and subscription promo copy.

### Redesigned Stats Dashboard (`apps/mobile/app/(main)/stats.tsx`)
Six ordered vertical sections composed from modular components in `apps/mobile/src/features/stats/`:
1. **`ProfileHeader`**: `"Your progress"` title, Noodle avatar, display name, `PRO` badge when active, chapter label, and `Account` button (hides full email and sign-out from the main view).
2. **`OverviewStatsGrid`**: 2x2 grid showing `Day streak`, `Total XP`, `Workouts`, and `Stars earned`.
3. **`CognitiveRadarCard`**: 6-axis interactive SVG hexagon chart supporting `This week` vs. `Since start` comparison toggles (`Current` in Cobalt `#243BC5`, `Previous week` / `Baseline` in Noodle Pink `#FF82AD`), tap-to-inspect axis details, honest `"Assessing"` gate indicators, deterministic progress insight, and collapsible `Skill breakdown`.
4. **`WeeklyActivityCard`**: Monday–Sunday XP bar chart with active day highlight and weekly total.
5. **`StreakStripCard` & `MonthlyCalendarSheet`**: Compact Monday–Sunday check-in strip (`currentStreak` and `Best`), opening a full monthly check-in calendar bottom sheet.
6. **`AchievementsSection`**: Shows top 3 prioritized badges with `"View all"` modal for all 9 persistent achievements.
- **`AccountSheet`**: Dedicated modal bottom sheet containing Lifetime Pro status/upgrade CTA, email, member-since date, editable display name (`PATCH /auth/profile`), Sign out, and `__DEV__` Replay Awakening control.

### Redesigned Workout Completion Screen (`apps/mobile/app/exercise/[stageId].tsx`)
- Performance-adapted headline (`"Mind sharpened!"`, `"Solid focus!"`, `"Stage cleared!"`, or `"No stars earned yet."`).
- `StarRewardBurst` + two-column metric strip (`XP earned` and `Cognitive pts`).
- **`Skills trained`** breakdown showing only positive incremental dimension contributions, or a calm replay notice when a stage is replayed without surpassing the previous best star rating.
- Newly unlocked achievement celebration cards with automatic acknowledgment via `POST /progress/achievements/ack`.

---

## 3. Database Schema, Migration & Backfill

Migration `0002_cognitive_progression_2_0` (`apps/api/alembic/versions/0002_cognitive_progression_2_0.py`, additive on `0001_initial_schema`):
- **`users`**: Added `display_name VARCHAR(64)` and `timezone_name VARCHAR(64) DEFAULT 'UTC'`.
- **`stage_attempts`**: Added `exercise_id VARCHAR(64)`, `earned_stars INTEGER`, `cognitive_points_delta DOUBLE PRECISION DEFAULT 0`, `scoring_version INTEGER DEFAULT 1`, `idempotency_key VARCHAR(128)`, and unique partial index `ix_stage_attempts_user_idempotency` on `(user_id, idempotency_key)`.
- **`exercise_metadata`**: Versioned catalog of exercise difficulty, max stars, base cognitive points, and 6-axis JSONB weights.
- **`user_exercise_best`**: Per-user best stars/score/points per unique `exercise_id` (`uq_user_exercise_best_user_ex`).
- **`cognitive_point_ledger`**: Immutable audit ledger storing incremental training point deltas per dimension per completion (`source_attempt_id`, `idempotency_key`).
- **`cognitive_snapshots`**: Historical snapshots (`baseline` immutable first snapshot, `current`, and point-in-time records).
- **`achievement_definitions` & `user_achievements`**: Persistent definitions for all 9 achievements and unlocked/celebrated tracking.
- **Rollback**: `alembic downgrade 0001_initial_schema` cleanly drops the 6 new tables, unique index, and additive columns.
- **Idempotent Backfill**: `backfill_existing_users` safely reconstructed `user_exercise_best`, `cognitive_point_ledger`, `cognitive_snapshots`, `users.streak_days`, and `user_achievements` for existing user `danishabbas2004@gmail.com` while preserving `768 XP`, `is_lifetime_pro=True`, and all 5 pre-existing `stage_attempts`.

---

## 4. Exercise Cognitive Metadata & Coverage Disclosure

| Stage | Exercise ID | Difficulty (Mult.) | Logical Reasoning | Problem Solving | Focus & Attention | Working Memory | Critical Thinking | Creative Thinking |
|---:|---|---|---:|---:|---:|---:|---:|---:|
| 1 | `signal_001` | `beginner` (1.00) | 0.00 | 0.00 | 0.65 | 0.20 | 0.15 | 0.00 |
| 2 | `deduction_001` | `easy` (1.25) | 0.45 | 0.20 | 0.10 | 0.25 | 0.00 | 0.00 |
| 3 | `first_principles_001` | `medium` (1.50) | 0.10 | 0.35 | 0.00 | 0.00 | 0.20 | 0.35 |
| 4 | `steelman_001` | `hard` (1.75) | 0.20 | 0.00 | 0.15 | 0.00 | 0.50 | 0.15 |
| 5 | `consequences_001` | `hard` (1.75) | 0.25 | 0.35 | 0.00 | 0.00 | 0.25 | 0.15 |

### Chapter 1 Coverage & Confidence Smoothing
To give immediate visual signal after early stages while preventing a single beginner exercise from inflating a dimension to 100%, scoring uses **Bayesian confidence smoothing** (`min_exercises >= 1`, `min_exposure >= 0.10`, `prior_exposure = 0.45`):
- **Untouched dimensions (`exposure = 0`)**: stay honestly `Assessing` (`None`) until an exercise actually engages them.
- **After Stages 1–3**: all **6 dimensions** activate (`50` to `63` for 3-star scores), so the user immediately sees a full Cognitive Profile polygon instead of a blank chart.
- **Full Chapter 1 (Stages 1–5)**: all 6 dimensions are assessed, with `working_memory` (`2` exercises, `0.5125` exposure) cleanly weighted lower than heavily trained dimensions like `critical_thinking` (`4` exercises, `1.7625` exposure).

---

## 5. Hybrid Scoring Formulas & Canonical Streaks

- **Star thresholds**: `score <= 0` -> `0` stars; `1..30` -> `1` star; `31..74` -> `2` stars; `75..100` -> `3` stars.
- **Difficulty multipliers**: `beginner=1.00`, `easy=1.25`, `medium=1.50`, `hard=1.75`, `expert=2.00`.
- **Candidate training points**:
  - `performance_ratio = earned_stars / max_stars`
  - `total_points = base_cognitive_points * performance_ratio * difficulty_multiplier`
  - `dimension_points[d] = total_points * cognitive_weights[d]`
- **Incremental replay protection**:
  - Points ledger receives only `max(0, candidate_total - previous_best_total)` split by `cognitive_weights`. Repeating a stage with equal or lower stars yields `0` additional cognitive points.
- **Confidence-smoothed normalized proficiency (`0..100`)**:
  - `proficiency[d] = 100 * sum(w_i,d * mult_i * best_perf_i) / (sum(w_i,d * mult_i) + 0.45)` across unique completed exercises with `best_stars > 0`, activated once `exercise_count >= 1` and `exposure >= 0.10`.
- **Historical snapshots**:
  - `baseline`: immutable first passing snapshot per dimension (`Since start`), preserving initial dimension values as later stages unlock new dimensions.
  - `previous_week`: as-of proficiency computed strictly from best performances on or before `today - 7 days` in the user's timezone (`reconstruct_best_records_as_of`), preventing future-attempt leakage.
- **Canonical streaks**:
  - Counts consecutive local calendar days with at least one `stage_attempts` row in `user.timezone_name` (active if checked in today or yesterday). Multiple workouts on the same day increment workouts/XP without double-counting streak days.

---

## 6. Verification & Honest Notes

### Executed Checks
- **Backend test suite** (`apps/api/tests/test_cognitive_progression.py`): Verified all 11 unit and live PostgreSQL integration tests pass (`Ran 11 tests`, covering scoring fixtures, metadata validation, coverage gate, replay delta/idempotency, timezone-aware streaks, as-of/baseline snapshots, all 9 achievements, profile PATCH, and achievement ack).
- **Mobile TypeScript check** (`npm --prefix apps/mobile run typecheck` -> `tsc --noEmit`): Passes with 0 errors.
- **Dash policy check**: Confirmed zero em dashes (`—`) or en dashes (`–`) in new/updated mobile UI files.
- **Headless Chromium visual QA (`360x800`)**: Verified Path header (`rewire.`, `2`, `768`, no Pro badge/gear), Chapter card, 6 Stats sections, Radar chart (`360px` viewport without horizontal scroll or label clipping), Streak strip, Achievements, and `AccountSheet`.

### Honest Limitations / Next Items
- Pre-2.0 `stage_attempts` did not record round-by-round timing or separate `earned_stars` values, so historical backfill mapped existing stored scores using `score_to_stars`.
- Visual QA ran on Expo Web at `360x800` viewport against local FastAPI + PostgreSQL; native iOS/Android Expo Go visual inspection and on-device touch testing remain for the user.
