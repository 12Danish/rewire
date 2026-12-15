# rewire. — Stage 1: `circuit.` Implementation Plan

## 1. Repository Audit Summary

### Installed Stack & Versions
- **Mobile (`apps/mobile/package.json`)**:
  - Expo SDK `^58.1.3`, React `19.3.0`, React Native `0.88.2`, Expo Router `~58.1.0`
  - `react-native-reanimated` `4.7.1` + `react-native-worklets` `0.13.0`
  - `react-native-svg` `15.16.0`
  - `expo-audio` `~58.0.12`, `expo-haptics` `~58.0.8`
  - `@react-native-async-storage/async-storage` `2.2.0`, `expo-secure-store` `~58.0.4`, `zustand` `^5.0.3`
- **Backend (`apps/api/`)**:
  - FastAPI (`0.2.0`), SQLAlchemy `2.0` async (`asyncpg`), PostgreSQL 16 (port `5433`), Alembic (`0001_initial_schema`, `0002_cognitive_progression_2_0`).
  - Existing progression engine (`app/services/progression.py`, `scoring.py`, `streaks.py`, `achievements.py`) already enforces `(user_id, idempotency_key)` uniqueness on `stage_attempts`, `user_exercise_best`, incremental `cognitive_point_ledger`, and 6D `cognitive_snapshots`.

### Verified Audio Assets & `ffprobe` Durations (`apps/mobile/assets/sounds/`)
All 6 new Circuit sound assets exist and were inspected with `ffprobe`:

| Asset Filename | Size | Measured Duration | Semantic Event | Notes & Choreography Fit |
|---|---:|---:|---|---|
| `tile_rotate.mp3` | 25.4 KB | `1.032s` | `tile_rotate` | Mechanical snap; throttle `seekTo(0)` to `>= 45ms` on rapid taps |
| `circuit_connect.mp3` | 73.2 KB | `3.024s` | `circuit_connect` | Subtle electrical link when newly energized count increases (`fadeOut` tail if needed) |
| `bulb_activate.mp3` | 97.4 KB | `4.032s` | `bulb_activate` | Destination bulb ignition (`400ms–1000ms` window) |
| `confetti_burst.mp3` | 97.4 KB | `4.032s` | `confetti_burst` | Confetti shower entry (`1000ms` mark) |
| `star_fill.mp3` | 97.4 KB | `4.032s` | `star_fill` | Rising liquid mustard fill inside each earned star |
| `star_reward.mp3` | 73.2 KB | `3.024s` | `star_reward` | Star settle + geometric sparkle burst (`320ms` stagger per star) |
| `button_tap.mp3` | 13.3 KB | `0.528s` | `ui_tap` | Reused for header/CTA/restart interactions |
| `exercise_complete.mp3` | 97.4 KB | `4.032s` | `stage_complete` | Reused where needed by non-Circuit stages |

> **Asset Hygiene**: Six Windows WSL `:Zone.Identifier` sidecar files (`bulb_activate.mp3:Zone.Identifier`, `circuit_connect.mp3:Zone.Identifier`, `confetti_burst.mp3:Zone.Identifier`, `star_fill.mp3:Zone.Identifier`, `star_reward.mp3:Zone.Identifier`, `tile_rotate.mp3:Zone.Identifier`) exist in `apps/mobile/assets/sounds/` and will be deleted in Phase 1.

---

## 2. Redundant Code & Dead-Weight Removal Manifest

To keep the repository lean and avoid parallel/duplicate game systems, the following Stage 1 (`Signal`) and legacy celebration files will be **deleted or consolidated**:

### Files to Delete Completely
1. `apps/mobile/src/features/games/signal/SignalGame.tsx` (19.6 KB Stroop game)
2. `apps/mobile/src/features/games/signal/SignalColorBlindToggle.tsx`
3. `apps/mobile/src/features/games/signal/signalGenerator.ts`
4. `apps/mobile/src/features/games/signal/types.ts` (extract `generateUuidV4()` into `apps/mobile/src/lib/uuid.ts` first)
5. `apps/mobile/app/welcome/signal.tsx` (replaced by `apps/mobile/app/welcome/circuit.tsx`)
6. `apps/mobile/src/components/StarRewardBurst.tsx` (replaced everywhere by the new SVG liquid-fill `AnimatedRewardStar.tsx` + `StageCompletionCelebration.tsx`)
7. `apps/mobile/assets/sounds/*.mp3:Zone.Identifier` (6 metadata files)

### Dead Code & Duplicate UI to Strip
1. **`apps/mobile/src/exercises/catalog.ts`**: Delete the unused 3-round multiple-choice `EXERCISE_CATALOG[1]` ("Signal: Stroop Interference") dummy entries; keep `EXERCISE_CATALOG` strictly for Stages 2–5 until they become interactive games.
2. **`apps/mobile/app/welcome/spark.tsx` & `apps/mobile/app/exercise/[stageId].tsx`**: Eliminate duplicated completion layout markup by rendering the single shared `<StageCompletionCelebration />` component for both guest Stage 1 (`circuit.`) and authenticated Stages 1–5.

---

## 3. Zero-Lag 60fps Performance Architecture

Based on lessons learned running Rewire on physical phones over Expo Go, `circuit.` is architected so **animations never touch the React render loop or block touch events**:

1. **Single Shared UI-Thread Master Clock for Electrical Flow**:
   - One `useSharedValue` phase clock (`0 -> 1`, `withRepeat(withTiming(...))` running purely on the Reanimated UI worklet thread) drives `strokeDashoffset` on all currently energized SVG paths via `useAnimatedProps`.
   - **Zero** `setInterval` or `requestAnimationFrame` loops in JavaScript; **zero** React state updates per animation frame.
2. **Cumulative SharedValue Rotation + Immutable Logical Orientation**:
   - Logical game truth is an immutable `Uint8Array` / tuple of 16 integer orientations (`0 | 1 | 2 | 3`).
   - Each `<CircuitTile />` owns an unbounded monotonic Reanimated `rotationDeg` shared value (`+= 90` on each accepted clockwise tap) animated with a fast magnetic spring (`damping: 16, stiffness: 360, mass: 0.52`, ~165ms settle) and press compression (`scale: 0.94 -> 1.0`).
   - Rapid 3× taps smoothly target `+270°` without `270° -> 0°` backward spin, dropped taps, or stale animation callbacks mutating logical state.
3. **Fine-Grained Tile Memoization (`React.memo`)**:
   - BFS connectivity on a 4×4 grid (16 nodes, max 32 edges) takes `< 0.05ms` and runs **only when a tile is tapped**.
   - `<CircuitTile />` receives primitive props (`kind`, `orientation`, `isEnergized`, `hopDistance`, `isTutorialTarget`, `onRotate`), so rotating one tile only re-renders that tile and any downstream tiles whose `isEnergized` boolean flipped.
4. **Isolated `<GameHUD />` Timer**:
   - The 1Hz upward elapsed-time counter (`00:18`) is isolated inside `<GameHUD />` (and pauses automatically via `AppState` when backgrounded), so timer ticks **never** re-render `<CircuitBoard />`.
5. **Bounded Single-Clock `<ConfettiShower />`**:
   - Uses 28 lightweight brand-colored geometric pieces driven by **one** shared fall progress value (`0 -> 1` over `2200ms`), `pointerEvents="none"`, and unmounts cleanly once finished.
6. **Preloaded Audio Pool with Rapid-Tap Cooldown**:
   - All sounds preload once via `soundController.preloadAll()`. `tile_rotate` enforces a `45ms` minimum retrigger interval so rapid multi-taps never queue overlapping decoder seeks.
7. **Stable Zustand References**:
   - All cross-screen store updates preserve referential stability when values haven't changed, and focus effects depend on primitive IDs (`user?.id`) with in-flight request deduplication.

---

## 4. Curated 4×4 Stage 1 Puzzle (`circuit_001`, v1) & Scoring

### Exhaustive Solver-Verified Board
Verified across all **269,158** reachable orientation states via exhaustive BFS:
- **Dimensions**: `4 × 4`
- **Power Source**: `(0, 0)` — Fixed (`East` output port), always energized.
- **Initial Live Pathway on Frame 1**: `(0, 1)` is a `straight` wire already oriented `East–West` (`rot = 1`), so yellow electricity visibly flows from `(0, 0)` into `(0, 1)` immediately on launch.
- **2-Second Interactive Tutorial Target**: `(0, 2)` (`tee` tile, initial `rot = 0` `N-E-S`). One clockwise tap (`rot = 1` `E-S-W`) immediately connects `(0, 1) -> (0, 2)`, triggers live current + `circuit_connect.mp3` + light impact haptic, and dismisses the tutorial hint.
- **Destination Bulb**: `(3, 3)` — Fixed (`North` input port), custom SVG bulb with filament, metallic base, golden fill, halo, and geometric rays.
- **Initial Board State (`[kind, initialOrientation, fixed]`)**:
  - Row 0: `source(0, fixed)`, `straight(1)`, `tee(0)`, `elbow(2)`
  - Row 1: `elbow(1)`, `elbow(0)`, `elbow(1)`, `straight(0)`
  - Row 2: `tee(1)`, `tee(2)`, `straight(0)`, `elbow(0)`
  - Row 3: `elbow(0)`, `straight(1)`, `elbow(3)`, `bulb(0, fixed)`
- **Proven Minimum Clockwise Taps**: **`8` moves** (unsolved initially; supports alternative valid branch configurations through T-junctions).

### Move-Efficiency Star & Score Thresholds
Speed is recorded as a secondary HUD metric only (no countdown, no speed penalty). Every valid completion earns at least 1 star:

| Stars | Accepted Moves (`circuit_001`, optimal = 8) | Mapped Normalized Score (`0..100`) | Rationale |
|---:|---|---|---|
| **3 Stars** | `8 – 11 moves` | `95` (up to `100` at 8 moves) | Optimal (`8`) plus up to `3` exploratory rotations |
| **2 Stars** | `12 – 18 moves` | `65` | Moderate experimentation while solving |
| **1 Star** | `19+ moves` | `30` | Completed with heavy trial-and-error; always unlocks Stage 2 |

### 6D Cognitive Metadata for `circuit_001`
Replaces `signal_001` on Stage 1 (`difficulty = "beginner"`, `multiplier = 1.00`, `base_cognitive_points = 100`, `max_stars = 3`):
- `problem_solving`: **`0.35`** (goal-directed path planning from source to bulb)
- `logical_reasoning`: **`0.25`** (reciprocal port & spatial constraint deduction)
- `working_memory`: **`0.20`** (holding multi-tile mental rotations in mind)
- `focus_attention`: **`0.10`** (selective visual pathway tracking)
- `creative_thinking`: **`0.10`** (discovering alternative valid branch routes)
- `critical_thinking`: **`0.00`**
*(Weights sum to `1.00`.)*

---

## 5. Architecture & File Layout

### Mobile (`apps/mobile/src/games/`)
```text
apps/mobile/src/
  lib/
    uuid.ts                          # Extracted UUID v4 helper
  games/
    core/
      types.ts                       # GameLifecycle, GameSessionState, StageCompletionContract
      gameSession.ts                 # Pure lifecycle transitions + monotonic active timer math
      useGameSession.ts              # AppState pause/resume, single-fire completion guard
    shared/
      feedback/
        gameAudio.ts                 # Semantic audio events -> soundController (45ms throttle)
        gameHaptics.ts               # Semantic haptics -> expo-haptics (graceful web/reducedMotion)
      components/
        GameHeader.tsx               # Safe-area back/exit, STAGE 01 label, global mute toggle
        GameHUD.tsx                  # Isolated Moves + upward Elapsed Timer + connection badge
        StageCompletionCelebration.tsx # Game-agnostic poster result screen (guest & auth)
        AnimatedRewardStar.tsx       # Custom SVG hollow star with rising mustard clipPath fill + sparkles
        ConfettiShower.tsx           # Single-clock 28-particle Bauhaus confetti overlay
    circuit/
      engine/
        types.ts                     # Direction (0..3), TileKind, CircuitTileDef, PuzzleDefinition, ConnectivityResult
        directions.ts                # Bitmask/port rotation helpers & reciprocal neighbour math
        rotateTile.ts                # Pure clockwise rotation + fixed-tile guard
        connectivity.ts              # Cycle-safe BFS from source -> energized tiles, edges, hop distances, bulb reached
        validatePuzzle.ts            # Structural & BFS solvability validator
        scoring.ts                   # Move-efficiency star & normalized score calculator
      puzzles/
        stageOnePuzzle.ts            # Versioned `circuit_001` (v1) 4x4 puzzle definition
      components/
        CircuitBoard.tsx             # Responsive non-scrolling 4x4 board + inter-tile connector bridges
        CircuitTile.tsx              # Memoized 3D Bauhaus tactile tile + Reanimated magnetic 90deg snap
        CircuitWire.tsx              # Layered SVG conductive tracks (stone inactive / mustard + cream core active)
        ElectricalFlow.tsx           # Single-clock animated dash pulse travelling along energized SVG paths
        PowerSource.tsx              # Cobalt generator core + mustard bolt + subtle idle pulse
        DestinationBulb.tsx          # Custom SVG filament bulb (off grey -> warm golden fill, halo & rays)
        CircuitTutorial.tsx          # Non-blocking 2-second highlight on (0,0)->(0,1) and (0,2) "Tap to rotate"
      hooks/
        useCircuitGame.ts            # Local board reducer, tutorial dismissal, 1000ms bulb hold choreography
      CircuitGameScreen.tsx          # Full Stage 1 screen transitioning cleanly into StageCompletionCelebration
```

### Thin Expo Router Screens
- `apps/mobile/app/welcome/circuit.tsx`: Guest first-launch Stage 1 (`circuit.`), persists result locally via `onboardingStore`, renders `StageCompletionCelebration` (`Continue ->` saves/routes to `/welcome/preview` & auth flow; `Return to map` opens `/welcome/preview`).
- `apps/mobile/app/exercise/[stageId].tsx`: Dispatches `stageNumber === 1` to `CircuitGameScreen` (authenticated submission) and Stages 2–5 to the scenario renderer, both sharing `StageCompletionCelebration`.

### Backend (`apps/api/app/`)
- `app/services/circuit_validator.py`: Pure Python mirror of `circuit_001` (v1) grid + BFS validator. Replays `moves: list[tuple[int, int]]` (or validates rotation sequence), rejects out-of-bounds/fixed-tile mutations or unsolved boards, and computes authoritative `move_count`, `earned_stars`, and `score`.
- `app/schemas/progress.py` & `app/routers/progress.py`:
  - Extend `CompleteStagePayload` with optional `circuit: CircuitSubmissionPayload | None` (required/validated when `circuit` payload is sent for Stage 1, keeping backward compatibility for existing tests).
  - Upgrade `POST /progress/sync-guest` (`GuestSyncPayload`) to validate and import guest `circuit_001` completions idempotently via `idempotency_key = f"guest-{payload.attempt_id}"`.
- `app/services/cognitive_catalog.py` & `app/services/progression.py`:
  - Update Stage 1 title to `"circuit."`, subtitle `"Every connection counts."`, `exercise_id = "circuit_001"`, and alias legacy `"signal_001"` DB records in `user_exercise_best` / `stage_attempts` to Stage 1 so pre-existing user progress (`danishabbas2004@gmail.com`) remains 100% intact without destructive migrations.

---

## 6. Phase-by-Phase Implementation Plan

### Phase 1 — Asset Hygiene, Audio/Haptic Semantic Layer & Game Session Core
- Delete the 6 `*.mp3:Zone.Identifier` metadata files in `apps/mobile/assets/sounds/`.
- Register the 6 new MP3 files in `SOUND_SOURCES` / `SOUND_VOLUMES` and `soundController.ts` with a `45ms` rapid-retrigger guard.
- Build `src/lib/uuid.ts`, `src/games/shared/feedback/{gameAudio,gameHaptics}.ts`, and `src/games/core/{types,gameSession,useGameSession}.ts` (monotonic active timer with `AppState` background pause and single-fire completion lock).

### Phase 2 — Pure TypeScript Circuit Engine & Solver-Verified Puzzle
- Implement `src/games/circuit/engine/{types,directions,rotateTile,connectivity,validatePuzzle,scoring}.ts` with zero React/RN imports.
- Author `src/games/circuit/puzzles/stageOnePuzzle.ts` (`circuit_001`, v1, 8-move minimum).
- Write comprehensive TypeScript unit tests covering rotations, wrapping, reciprocal port matching, boundary checks, cycles, T-branches, alternative solutions, puzzle validation, and star thresholds.

### Phase 3 — Tactile 4×4 Board, Magnetic Rotation & 2-Second Interactive Tutorial
- Build `GameHeader`, isolated `GameHUD`, `PowerSource`, `DestinationBulb` (off/on SVG artwork), `CircuitWire`, memoized `CircuitTile` (3D offset Bauhaus depth + magnetic 90° Reanimated spring), `CircuitBoard` (responsive square geometry + aligned edge bridges so current never jumps across empty gaps), and non-blocking `CircuitTutorial` (`"Tap to rotate"` on `(0, 2)`, persisted once understood).

### Phase 4 — Live Electrical Propagation & Bulb Ignition Choreography
- Wire `ElectricalFlow` using a **single shared UI-thread Reanimated phase clock** so travelling pale-cream/mustard energy pulses visibly follow straight, curved quarter-turn, and T-branch SVG wire geometry in the direction of propagation from `(0, 0)`.
- Implement immediate disconnection fade when a path is broken and the `0–1000ms` completion hold when current reaches `(3, 3)` (filament light-up, warm mustard fill, geometric rays, `bulb_activate.mp3`, success haptic).

### Phase 5 — Reusable Celebration (`ConfettiShower` + Liquid-Fill `AnimatedRewardStar`) & Redundant Code Removal
- Build `ConfettiShower.tsx` (28 Bauhaus geometric particles, single shared progress clock, `pointerEvents="none"`).
- Build `AnimatedRewardStar.tsx` (3 large hollow custom SVG stars with rising bottom-to-top clipped mustard liquid fill, spring settle, geometric sparkles, staggered `star_fill.mp3` / `star_reward.mp3` + reward haptics; unearned stars stay hollow; reduced-motion instant settle).
- Build game-agnostic `StageCompletionCelebration.tsx` (`"STAGE 01 COMPLETE"`, `"You made the connection."`, `+XP`, Moves & Time metrics, celebrating Noodle, `"Continue →"` and `"Return to map"`).
- Delete `src/features/games/signal/*`, `app/welcome/signal.tsx`, `StarRewardBurst.tsx`, and Stage 1 dummy rounds in `src/exercises/catalog.ts`; add `app/welcome/circuit.tsx` and wire `app/index.tsx`, `AwakeningSequence.tsx`, `welcome/preview.tsx`, `welcome/spark.tsx`, and `exercise/[stageId].tsx`.

### Phase 6 — FastAPI Authoritative Validation, Guest Sync & Journey Map Integration
- Implement `apps/api/app/services/circuit_validator.py` + update `/progress/stages/{stage_number}/complete` and `/progress/sync-guest` to validate `circuit_001` move sequences authoritatively and prevent duplicate XP awards.
- Update Stage 1 metadata across `cognitive_catalog.py`, `progression.py`, `stageMeta.ts` (`shortTitle: "circuit."`, `"Make the connection."`), `StagePreviewSheet.tsx`, and `GuestSaveSheet.tsx`, keeping legacy `signal_001` DB rows seamlessly aliased so existing user XP/stars/streaks stay intact.

### Phase 7 — Automated Test Suites & 4-State Visual Screenshot QA
- Run Circuit engine & game-session tests, FastAPI Circuit validation/idempotency/guest-sync tests (`unittest`), `tsc --noEmit`, and zero-em-dash checks.
- Render and visually inspect actual mobile-viewport (`360×800`) screenshots of all 4 required states:
  1. Initial `circuit.` board (with `(0,0)->(0,1)` pre-energized & non-blocking tutorial cue).
  2. Partially energised circuit mid-solve.
  3. Solved circuit during bulb illumination hold.
  4. `StageCompletionCelebration` with confetti & liquid-filled mustard stars.
- Tune any spacing, stroke alignment, or timing defects before committing cleanly on `feat/awakening-onboarding`.

---

## 7. Recommended Milestone Grouping for Execution

To ship cleanly with verifiable checkpoints:
- **Milestone A (Phases 1 + 2)**: Cleanup `:Zone.Identifier` files, build shared audio/haptics/session core + pure TypeScript `circuit.` engine + solver-verified `circuit_001` puzzle + engine unit tests.
- **Milestone B (Phases 3 + 4 + 5)**: Full tactile `circuit.` board, single-clock live electrical pulses, bulb ignition, reusable `ConfettiShower` + liquid-fill `AnimatedRewardStar` + `StageCompletionCelebration`, and deletion of all redundant `Signal` / `StarRewardBurst` code.
- **Milestone C (Phases 6 + 7)**: FastAPI authoritative move-sequence validation, guest offline sync, Journey Map `"circuit."` update, backend integration tests, and 4-state `360×800` visual screenshot inspection.

---

## 8. Final Implementation & Verification Record

### Implemented Deliverables
- **Pure TypeScript Circuit Engine & Curated Puzzle**: `apps/mobile/src/games/circuit/engine/` (`types`, `directions`, `rotateTile`, `connectivity`, `scoring`, `validatePuzzle`) + `puzzles/stageOnePuzzle.ts` (`circuit_001` v1, 8-tap minimum verified across all 269,158 states).
- **Reusable Game Infrastructure**: `apps/mobile/src/games/core/` (`gameSession`, `useGameSession`), `apps/mobile/src/games/shared/feedback/` (`gameAudio`, `gameHaptics`), and `apps/mobile/src/games/shared/components/` (`GameHeader`, `GameHUD`, `ConfettiShower`, `AnimatedRewardStar`, `StageCompletionCelebration`).
- **Tactile Circuit UI & Single-Clock Flow**: `CircuitBoard`, `CircuitTile`, `CircuitWire`, `PowerSource`, `DestinationBulb`, `CircuitTutorial`, `useCircuitGame`, `CircuitGameScreen`, and `app/welcome/circuit.tsx`.
- **Authoritative FastAPI Validation & Legacy Migration**: `apps/api/app/services/circuit_validator.py`, updated `/progress/stages/{stage_number}/complete` and `/progress/sync-guest`, updated Stage 1 metadata (`circuit_001` with 6D weights), and atomic FK-safe `signal_001 -> circuit_001` migration in `seed_reference_tables`.
- **Redundant Code Removed**: Deleted `apps/mobile/src/features/games/signal/*`, `apps/mobile/app/welcome/signal.tsx`, `apps/mobile/src/components/StarRewardBurst.tsx`, Stage 1 dummy rounds in `apps/mobile/src/exercises/catalog.ts`, and all 6 `:Zone.Identifier` sound sidecar files.

### Verified Test & Visual QA Results
- **TypeScript (`tsc --noEmit`)**: Passed with `0` errors.
- **TypeScript Engine & Session Unit Tests**: `PASS CircuitEngine (8/8)` and `PASS GameSession (3/3)`.
- **Backend Unit & Live PostgreSQL Integration Tests**: `Ran 14 tests in 1.128s — OK` (`test_circuit_game.py` + `test_cognitive_progression.py`).
- **Headless Chromium `360×800` Visual QA**: Verified all 4 states (`scrollWidth = 360`, zero overflow) — initial board with `(0,0)->(0,1)` flow and `"Tap to rotate"` cue, partially energized network mid-solve, fully lit golden bulb during `1050ms` hold, and `StageCompletionCelebration` with 3 large liquid-filled mustard stars, celebrating Noodle, `+120 XP`, `8 Moves`, `Continue →`, and `Return to map`.
- **Missing Audio Assets**: None — all 6 required Circuit MP3 files and reused existing assets are present and preloaded.
