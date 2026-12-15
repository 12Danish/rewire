# rewire. — Stage 2: `echo.` Implementation Plan

> **Status:** Planning deliverable only (awaiting explicit approval before any code, asset, or schema modifications).  
> **Target Stage:** Stage 2 (replaces legacy multiple-choice *Constraint Deduction Matrix* / `deduction_001`).  
> **Signature Interaction:** Watch the pink signal -> Remember its journey -> Watch the constellation dissolve -> Trace the remembered path -> Feel magnetic connections -> Hear the melody return -> Bring the constellation back to life.

---

## 1. Executive Summary

`echo.` (*"Every thought leaves a trace."*) is the second interactive cognitive game in **rewire.**, positioned immediately after Stage 1 (`circuit.`) and before Stage 3 (`impulse.`). Whereas `circuit.` challenges spatial mental rotation and goal-directed planning with tactile square tiles and mustard-yellow electricity, `echo.` shifts the sensory language to **organic floating constellations, living Noodle-pink electricity (`#FA6394` / `#FF3B7F`), continuous finger tracing, magnetic node snapping, and pentatonic musical feedback**.

Each Stage 2 play consists of **three escalating rounds** (sequence lengths **3**, **5**, and **7** across **9 stable, organically arranged nodes**), designed to feel effortless to learn on Round 1 and deeply rewarding across ~40–60 seconds of unhurried play.

Architecturally, `echo.` builds directly on the reusable infrastructure already shipped for `circuit.`:
- Shared session lifecycle & monotonic background-safe timer (`src/games/core/`).
- Shared header (Home, Stage badge, Hint `?`, global mute), celebration poster (`StageCompletionCelebration`), confetti (`ConfettiShower`), and liquid-fill SVG stars (`AnimatedRewardStar`) in `src/games/shared/components/`.
- Shared semantic audio & non-blocking haptic adapters (`src/games/shared/feedback/`, `src/lib/soundController.ts`, `src/lib/haptics.ts`).
- Existing FastAPI progression, idempotency, 6D cognitive scoring, streak, and achievement pipeline (`apps/api/app/routers/progress.py`, `services/progression.py`, `services/scoring.py`) with **zero database migrations required**.

---

## 2. Research Rationale

### Research Inspiration
`echo.` is inspired by the **Corsi Block-Tapping Task** (Corsi, 1972; Kessels et al., 2000), a classic paradigm in visuospatial working-memory research in which a participant observes a sequence of spatial locations illuminated in order and reproduces that exact sequence as span length increases.

### How `echo.` Adapts the Paradigm
`echo.` translates Corsi's discrete block-tapping structure into a tactile mobile game by adding:
1. **Continuous finger-tracing** across an organic nine-node constellation (with full **discrete tap-to-select** parity for accessibility and user preference).
2. **Animated pink electrical paths** travelling between nodes so order is perceived as fluid spatial motion rather than abrupt flashes.
3. **Magnetic node attraction** and haptic confirmation on selection.
4. **Pentatonic musical cues** bound consistently to each node so sequences form short memorable melodies.

### Product Positioning & Scientific Honesty
Because visible connecting pathways and consistent musical pitches supply multimodal (spatial + auditory) encoding cues beyond a pure visuospatial span test, `echo.` must be described as a **multisensory sequence-memory challenge**, **not** a standardised clinical Corsi assessment.

- **Never claim:** scientific validation, IQ improvement, general intelligence gains, or proven real-world memory transfer.
- **Approved product language:** *"Every thought leaves a trace."*, *"Remember the path."*, *"Recreate the signal."*, *"Challenge your memory."* (Note: in user-facing UI strings, avoid em dashes `—` and en dashes `–` per established project style rules.)

---

## 3. Repository Audit Findings

### 3.1 Installed Stack & Versions (Verified from `apps/mobile/package.json` & `apps/api/`)
- **Mobile:** Expo `^58.1.3`, React `19.3.0`, React Native `0.88.2`, Expo Router `~58.1.0`, TypeScript `~6.0.3`, Zustand `^5.0.3`, `lucide-react-native` `^0.469.0`.
- **Animation, Vector & Gestures:** `react-native-reanimated` `4.7.1`, `react-native-worklets` `0.13.0`, `react-native-svg` `15.16.0`, `react-native-gesture-handler` `~3.3.0`.
- **Audio, Haptics & Storage:** `expo-audio` `~58.0.12`, `expo-haptics` `~58.0.8`, `@react-native-async-storage/async-storage` `2.2.0`, `expo-secure-store` `~58.0.4`.
- **Backend:** FastAPI (`apps/api/app/main.py`), async SQLAlchemy 2.0 + `asyncpg`, PostgreSQL 16 (port `5433`), Alembic migrations `0001_initial_schema.py` and `0002_cognitive_progression_2_0.py`, Python `unittest` suite (`15` passing tests across `test_circuit_game.py` and `test_cognitive_progression.py`).

### 3.2 Critical Infrastructure Gaps Discovered
1. **Missing `<GestureHandlerRootView>` in `apps/mobile/app/_layout.tsx`:**  
   `react-native-gesture-handler` `~3.3.0` is installed, but `RootLayout` currently renders `<SafeAreaProvider>` directly without wrapping the tree in `<GestureHandlerRootView style={{ flex: 1 }}>`. On Android (and reliably across iOS modals/stacks), `GestureDetector` requires `GestureHandlerRootView` at the root. **Must be added before Phase 4.**
2. **`expo-audio` Pitch Correction Defaults to `true` (`shouldCorrectPitch`):**  
   Inspected `node_modules/expo-audio/build/Audio.types.d.ts` (L230–235) and `AudioModule.types.d.ts` (L109–157): `AudioPlayer.shouldCorrectPitch` defaults to `true`, and `playbackRate` on mobile supports `0.5`–`2.0`. Currently `soundController.ts` calls `player.setPlaybackRate(rate)` without setting `player.shouldCorrectPitch = false`, which preserves pitch instead of shifting musical pitch. Additionally, a single `AudioPlayer` per `SoundCueKey` clips `echo_node.mp3`'s `1.49s` decay tail when notes fire every `550ms`.
3. **Measured Echo Audio Assets (`ffprobe` / `ffmpeg` on `apps/mobile/assets/sounds/`):**  
   All four Echo MP3s already exist (48 kHz stereo, 192 kbps), along with **4 Windows WSL `:Zone.Identifier` sidecar files** that must be deleted in Phase 1:

   | File | Total Duration | Leading Silence | Active Window (`>-40 dB`) | Mean / Peak Loudness | Calibration Action |
   |---|---:|---:|---:|---|---|
   | `echo_node.mp3` | `3,024 ms` | `0 ms` | `0–1,488 ms` | `-22.2 / -5.3 dB` | Gain `0.60`; use 3-voice polyphonic pool so overlapping notes ring naturally |
   | `echo_dissolve.mp3` | `6,024 ms` | **`239 ms`** | `239–3,827 ms` | **`-44.3 / -23.3 dB` (very quiet)** | Gain `1.00`; trigger `220 ms` before visual fade; `fadeOut(220 ms)` at end of `~850 ms` dissolution |
   | `echo_error.mp3` | `2,040 ms` | `0 ms` | `0–922 ms` | `-20.8 / -3.7 dB` | Gain `0.46` (warm, non-punitive tone) |
   | `echo_complete.mp3` | `5,040 ms` | `0 ms` | `0–2,587 ms` | `-20.6 / -1.2 dB` | Gain `0.58`; fade smoothly before stage celebration confetti if final round |

   *(Verified: there is no `echo_trace.mp3` asset; continuous tracing audio is excluded from scope.)*
4. **No Authenticated Offline Pending-Attempt Queue Yet:**  
   `onboardingStore.ts` only persists guest Stage 1 (`rewire:guest_stage1_result:v2`). Authenticated stage completions (`progressStore.completeStage`) currently POST directly without persisting a retry queue to `AsyncStorage` if the network drops mid-submission. Phase 7 will add a lightweight, idempotency-keyed pending-submission queue in `progressStore` so completed Echo runs survive network drops or app restarts.
5. **Existing Stage 2 Database Rows (`deduction_001`):**  
   Active accounts (including `danishabbas2004@gmail.com`) already hold `deduction_001` rows in `exercise_metadata`, `user_exercise_best`, `cognitive_point_ledger`, and `stage_attempts`. Fortunately, `seed_reference_tables` in `apps/api/app/services/progression.py` (L107–176) already implements an **atomic FK-safe alias migration** via `LEGACY_EXERCISE_ID_ALIASES` (proven for `signal_001 -> circuit_001`). Adding `"deduction_001": "echo_001"` preserves all existing user history with **zero Alembic migrations**.

### 3.3 Documentation vs. Implementation Inconsistencies Noted
- `docs/BLUEPRINT.md` still describes an auth-first onboarding order, Reanimated 3, and `assets/noodle/`, whereas the actual app uses guest-first Awakening -> Stage 1 `circuit.` -> Spark -> Preview -> Auth, Reanimated `4.7.1`, and `assets/images/noodle-*.png`.
- `docs/implementation-plans/CIRCUIT_IMPLEMENTATION_PLAN.md` lists a standalone `ElectricalFlow.tsx` file, whereas live electrical flow was implemented directly inside `CircuitWire.tsx` + `CircuitBoard.tsx`.
- `GameHeader.tsx` has already evolved beyond `docs/implementation-plans/CIRCUIT_IMPLEMENTATION_PLAN.md` (commit `cc11e3d`) to include `backIcon?: 'back' | 'home'` and `onHint?: () => void`, plus `Skip stage` support exists in both backend (`record_stage_skip`) and mobile (`progressStore.skipStage`). Echo will inherit Home, Hint (`?`), Mute, and Skip stage out of the box.

---

## 4. Existing Infrastructure Reuse Matrix

| Capability | Existing File / Symbol | Reuse Strategy for `echo.` | Changes Required |
|---|---|---|---|
| Session lifecycle & monotonic active timer | `src/games/core/{types,gameSession,useGameSession}.ts` | Reuse directly for stage-level lifecycle (`initializing`, `tutorial`, `playing`, `completing`, `completed`, `abandoned`) & AppState pause/resume | Add `'echo'` to `GameType` union; keep Echo round states separate inside `src/games/echo/engine/` |
| Top game header (Home, Stage badge, Hint `?`, Mute) | `src/games/shared/components/GameHeader.tsx` | Reuse as-is (`stageLabel="STAGE 02"`, `backIcon="home"`, `onHint`, `soundMuted`, `onToggleMute`) | None |
| Celebration poster (Confetti + 3 liquid-fill SVG stars + Noodle + XP + Skills + Achievements + Retry) | `src/games/shared/components/{StageCompletionCelebration,AnimatedRewardStar,ConfettiShower}.tsx` | Reuse verbatim for both passing (`1–3` stars) and zero-star (`0` stars, Sad Noodle) outcomes | None (optionally allow custom retry pill/button copy if needed; existing `passed = contract.earnedStars > 0` already handles 0-star Sad Noodle retry!) |
| Audio engine | `src/lib/soundController.ts`, `src/features/awakening/{types,constants}.ts` | Extend `SoundCueKey`, `SOUND_SOURCES`, `SOUND_VOLUMES` with the 4 `echo_*` cues | Add `preservePitch?: boolean` + 3-voice polyphonic helper `playPolyphonic()` for `echo_node` |
| Semantic game audio adapter | `src/games/shared/feedback/gameAudio.ts` | Extend `GameSoundEvent` with `echo_node`, `echo_dissolve`, `echo_error`, `echo_complete` + `preloadEchoSounds()` | Additive only; keep Circuit events untouched |
| Non-blocking haptics adapter | `src/games/shared/feedback/gameHaptics.ts` & `src/lib/haptics.ts` | Reuse verbatim (`selection`, `light_impact`, `success`, `error`, `reward`) | None |
| Brand & pink neural tokens | `src/theme/colors.ts` (`colors.neural.*`, `colors.brand.*`, `colors.background.*`) | Reuse verbatim (`active: '#FA6394'`, `pulse: '#FF3B7F'`, `halo: 'rgba(250, 99, 148, 0.22)'`, `subtle: '#FDE8F0'`, `dormant: '#C8C2B6'`) | None |
| Stage player router | `apps/mobile/app/exercise/[stageId].tsx` | Dispatch `stageNumber === 2` to `<EchoGameScreen />` identically to `stageNumber === 1` -> `<CircuitGameScreen />` | Add `stageNumber === 2` branch + Echo completion contract builder |
| Journey Map metadata & icon | `src/features/journey/stageMeta.ts`, `StageIcon.tsx`, `app/welcome/preview.tsx` | Update Stage 2 display name (`echo.`), subtitle (`Remember the path.`), pillar label (`Spatial Memory`), and custom SVG pink-constellation icon | Targeted Stage 2 edits only |
| Progress API & store | `src/api/client.ts`, `src/store/progressStore.ts` | Extend `completeStageApi` / `completeStage` with optional `echo?: EchoSubmissionPayload` | Add `EchoSubmissionPayload` + lightweight AsyncStorage pending-attempt retry helper |
| FastAPI completion, skip, streaks, 6D scoring, achievements | `apps/api/app/routers/progress.py`, `services/{progression,scoring,streaks,achievements,cognitive_catalog}.py` | Reuse entire progression transaction; plug in new `echo_validator.py` mirror of `circuit_validator.py` | Add `EchoSubmissionIn` to `CompleteStagePayload`, update `STAGE_CATALOG[1]` & `EXERCISE_METADATA_SEED[1]`, add `deduction_001 -> echo_001` alias |
| Mobile TS test runner | `src/games/core/__tests__/testRunner.ts` | Reuse `runSuite`, `assertEqual`, `assertDeepEqual` for Echo engine, hit-detection, and lifecycle unit suites | None |

---

## 5. Gameplay Specification

### 5.1 Core Loop
1. **Board:** Nine dormant circular nodes arranged in a curated, gently organic constellation inside a square/near-square responsive play area on `#F5F0E6` Warm Cream.
2. **Observation:** A glowing pink spark leaves the first node, travels smoothly along a subtly curved pathway to the next node, illuminates each visited node in sequence, leaves a glowing pink connection trail behind it, and plays that node's musical pitch.
3. **Hold & Dissolution:** The completed constellation briefly holds (`650 ms`), then dissolves (`850 ms`) with separating geometric particles and `echo_dissolve.mp3` until every node returns to its dormant stone state (leaving zero visual hints).
4. **Recall (Trace or Tap):** The player touches the first remembered node and drags continuously across subsequent nodes (or taps nodes individually, or lifts and resumes from the last accepted node).
   - **Correct next node:** Magnetic snap, node lights up in Noodle pink, committed pink curve locks in, musical note plays, light selection haptic fires, recall progress dot fills.
   - **Incorrect node:** Input locks for the round, segment & wrong node flash vermilion (`#D94A38`) with a brief horizontal shake, `echo_error.mp3` + error haptic play, path dissolves, encouraging copy (*"Echo lost." / "A new path awaits."*) displays, and the game advances cleanly to the next round (or stage result after Round 3).
   - **Complete sequence:** Final node snaps, coordinated energy pulse sweeps the reconstructed constellation, geometric sparkles burst, `echo_complete.mp3` + success haptic play, *"Perfect echo."* appears, round pill turns successful, and the game transitions to the next round (or stage celebration after Round 3).

### 5.2 First-Time Interactive Tutorial (Built Into Round 1)
No separate tutorial level or blocking modal is needed:
- Round 1 starts directly on the 9-node board with dynamic instruction **"Watch the signal."**
- Node 0 briefly primes (`200 ms` anticipation pulse), then the curated 3-node sequence plays at a relaxed `800 ms` interval.
- After dissolution, instruction switches to **"Recreate the echo."** with subtle subcopy **"Trace the same path with your finger, or tap each node in order."**
- On first-ever Echo entry (tracked via `echoTutorialDone` in `onboardingStore`), a brief, subtle, non-spoiling animated finger-arc hint appears below the board (never pointing to the answer node) and dismisses on the first accepted node.
- The existing `?` button in `GameHeader` opens a concise **"How to play echo."** sheet anytime (pausing observation/recall safely while open).

### 5.3 Stage 2 Scope Controls
- **Included:** 3 rounds (lengths 3, 5, 7), 9 fixed nodes per session, continuous tracing + discrete tap parity, upward active elapsed time (for analytics, no countdown), Home button, Hint `?` modal, Skip stage button (unlocks Stage 3 with 0 XP / 0 stars, replayable anytime).
- **Excluded from MVP:** Countdown timers, moving nodes, distractor sparks, reverse-order recall, difficulty picker, continuous drag audio.

---

## 6. Visual Design Specification

Aligned strictly with **Contemporary Bauhaus Editorial + Noodle Pink Energy**:

| Visual Element | Exact Palette Token / Treatment |
|---|---|
| Screen background | `colors.background.primary` (`#F5F0E6` Warm Cream) |
| Board ambient field | Subtle flat Bauhaus instrumentation directly on `#F5F0E6` (no heavy box card): faint concentric orbital arcs & subtle construction hairlines in `rgba(216, 211, 200, 0.55)` (`1px` dashed/thin stroke), non-interactive |
| Dormant node | Solid offset bottom depth slab (`#CEC7B8`, `3px` vertical offset), warm stone face (`#EFECE4`), `1.5px` border (`#D8D3C8`), muted core dot (`#B8B1A3`), ultra-subtle resting breath (`scale 1.00 <-> 1.02`, staggered, disabled in reduced motion) |
| Active / recalled node | Solid offset pink depth slab (`#C83B6B`), pink-tinted surface (`#FDE8F0`), saturated pink core (`#FA6394`), crisp pale highlight dot (`#FFF5F8`), expanding halo ring (`rgba(250, 99, 148, 0.22)`) |
| Incorrect node & trail | Vermilion core/ring (`#D94A38`), muted blush surface (`#FCECEB`), `±5px` damped horizontal shake (`240 ms`) |
| Committed energy connection | Smooth quadratic Bézier curve: outer soft glow stroke (`#FA6394` at `0.24` opacity, `10px`), main body (`#FA6394`, `4.5px`, round caps), luminous inner core (`#FFF0F5`, `1.6px`) |
| Travelling observation spark | Concentrated pink orb (`#FF3B7F` + `#FFFFFF` center, `r = 6.5`) riding along the quadratic Bézier curve with progressive stroke reveal behind it |
| Active finger trail | Elastic pink polyline/curve from last accepted node center to pointer (or magnetically bent toward hovered node center), `3.5px` `#FF3B7F` with soft `8px` translucent halo; retracts smoothly (`140 ms`) on finger lift |
| Screen composition (top to bottom, zero scroll on `360x800`+) | 1. `<GameHeader stageLabel="STAGE 02" backIcon="home" onHint onToggleMute />`<br>2. Compact title: **`echo.`** + *"Every thought leaves a trace."*</br>3. Compact `<EchoRoundProgress />` (3 round pills: `1`, `2`, `3` showing current / restored / missed)<br>4. Single dynamic `<EchoInstruction />` line (e.g., *"Watch the signal."*, *"Recreate the echo."*)<br>5. Centered responsive `<EchoBoard />` (~86–90% width, clamped cleanly to available vertical space)<br>6. `<EchoRecallDots />` (3 / 5 / 7 small pill indicators filling as nodes are recalled, never showing positions)<br>7. Minimal footer row: contextual subcopy + subtle `Skip stage` action (hidden/muted during active drag so it is never accidentally tapped) |

### 6.1 Nine-Node Organic Constellation Layout (Single Source of Truth)
Defined once in `src/games/echo/config/constellationLayouts.ts` using normalized coordinates `(nx, ny) ∈ [0.12, 0.88]`:

| Node ID | Band | `(nx, ny)` | Musical Note (C Maj Pentatonic) | Playback Rate (`echo_node.mp3`) |
|---|---|---:|---|---:|
| `n0` | Upper-left | `(0.22, 0.16)` | E3 | `0.630` |
| `n1` | Upper-center | `(0.52, 0.13)` | G3 | `0.749` |
| `n2` | Upper-right | `(0.81, 0.21)` | A3 | `0.841` |
| `n3` | Mid-left | `(0.15, 0.48)` | C4 | `1.000` |
| `n4` | Center (slight offset) | `(0.49, 0.46)` | D4 | `1.122` |
| `n5` | Mid-right | `(0.84, 0.52)` | E4 | `1.260` |
| `n6` | Lower-left | `(0.24, 0.80)` | G4 | `1.498` |
| `n7` | Lower-center | `(0.55, 0.85)` | A4 | `1.682` |
| `n8` | Lower-right | `(0.82, 0.78)` | C5 | `2.000` |

**Geometric Guarantees:**
- Minimum pairwise normalized distance between any two nodes is `>= 0.28` (`>= 92 dp` on a `330 dp` board), guaranteeing zero overlap and comfortable `>= 56 dp` touch targets.
- Every rendering layer (SVG nodes, curved connections, spark path, elastic finger trail, hit detector, magnetic snapper, and screen-reader `Pressable` overlays) consumes the exact same `projectNode(node, boardSize)` helper.

---

## 7. Round Lifecycle Diagram

Shared session lifecycle (`useGameSession`: `initializing -> tutorial -> playing -> completing -> completed | abandoned`) governs **stage-level** timing, pause/AppState, and single-fire completion. Echo's **round-level** state machine runs cleanly inside `playing` (with a monotonic `roundToken` / `playbackGeneration` integer that invalidates stale callbacks on restart, pause, or unmount):

```mermaid
stateDiagram-v2
    [*] --> initializing
    initializing --> preparing_round: Board measured & audio preloaded

    preparing_round --> observing: Start round (inc playbackToken)
    observing --> holding_sequence: Final node illuminated
    holding_sequence --> dissolving: Hold elapsed (650ms)
    dissolving --> recalling: Dissolution complete (850ms) & input unlocked

    recalling --> recalling: Valid next node accepted (remaining > 0)
    recalling --> round_success: Final expected node accepted
    recalling --> round_failure: Incorrect node committed

    round_success --> transitioning_next: Celebration pulse (1100ms) [round < 3]
    round_success --> completing_stage: Celebration pulse (1200ms) [round == 3]

    round_failure --> transitioning_next: Error feedback & dissolve (1050ms) [round < 3]
    round_failure --> completing_stage: Error feedback & dissolve (1050ms) [round == 3]

    transitioning_next --> preparing_round: Brief clear pause (350ms)

    completing_stage --> stage_completed: successfulRounds >= 1 (1..3 stars)
    completing_stage --> stage_unsuccessful: successfulRounds == 0 (0 stars)

    observing --> paused: App backgrounded / Hint modal
    holding_sequence --> paused: App backgrounded / Hint modal
    dissolving --> paused: App backgrounded / Hint modal
    recalling --> paused: App backgrounded / Hint modal

    paused --> observing: Resume (if interrupted during observe/hold/dissolve -> replay same sequence)
    paused --> recalling: Resume (if interrupted during recall -> preserve accepted nodes)

    stage_completed --> [*]
    stage_unsuccessful --> [*]
```

**Transition Invariants:**
- Input is **strictly gated** to `phase === 'recalling'`. Any gesture/tap during `preparing_round`, `observing`, `holding_sequence`, `dissolving`, `round_success`, `round_failure`, `paused`, or `completing_stage` is ignored.
- Each round can emit **at most one** outcome (`success` or `failure`), guarded by pure state transition checks.
- Stage completion fires **at most once** per `sessionId` via `useGameSession().beginCompletion()`.

---

## 8. Gesture Interaction Architecture

### 8.1 Dual Input Support (Continuous Tracing + Discrete Tapping)
Both input styles share the **exact same logical commit function** `commitNodeSelection(nodeId)`:
1. **Continuous Finger Tracing (`Gesture.Pan()` via `react-native-gesture-handler`):**
   - `minDistance(0)` so touching down on a node immediately initiates engagement.
   - `onBegin`: Check hit against all 9 nodes; if starting on the first node (when `recalled.length === 0`) or touching near the last accepted node (when resuming), activate the live trail. If tapping a distinct next node directly while `recalled.length > 0`, commit it immediately.
   - `onUpdate` (runs on **UI thread worklet**): Updates `pointerX`, `pointerY`, and computes nearest candidate node distance + magnetic bend point in shared values (`0` React re-renders per frame!). Runs segment-to-circle hit detection from `(prevX, prevY)` to `(currX, currY)` and bridges ONLY newly entered node IDs to JS via `scheduleOnRN` / `runOnJS`.
   - `onEnd` / `onFinalize`: Retracts the temporary elastic tail (`140 ms` spring/timing) while **preserving all committed connections** on the board so the player can lift their finger and resume anytime.
2. **Discrete Tap Fallback & Web/Accessibility Support:**
   - Each node also supports a clean tap interaction (both via `Gesture.Tap()` / `onBegin` hit and accessible `Pressable` overlay when screen-reader mode or Expo Web mouse-click is used), ensuring full usability without continuous dragging.

### 8.2 Geometry, Hit Radii & Fair Magnetic Snapping
All thresholds scale proportionally to `boardSize` (reference `330 dp` board):
- **Visual Node Radius (`R_vis`):** `0.068 * boardSize` (~`22.5 dp` radius -> `45 dp` visual diameter).
- **Acceptance Hit Radius (`R_hit`):** `0.092 * boardSize` (~`30.4 dp` radius -> `60.8 dp` touch target diameter, well above Apple/Material `44–48 dp` minimum).
- **Magnetic Attraction Radius (`R_mag`):** `0.135 * boardSize` (~`44.5 dp` radius; strictly less than half the `92 dp` minimum inter-node spacing so magnetic zones **never overlap**).
- **Anti-Spoiler Fairness Rule:** Magnetic pull applies **identically to ALL unselected candidate nodes** within `R_mag` — never selectively to the correct answer! The trail subtly bends (`lerp` strength up to `0.42` proportional to proximity) and the hovered candidate node gently scales (`1.06`) before commitment; sequence correctness is evaluated **only when `dist <= R_hit` commits the selection**.

### 8.3 Fast-Swipe Segment-to-Circle Intersection (`hitDetection.ts`)
Pure TypeScript geometric engine:
- Given previous pointer `P0` and current pointer `P1`, compute closest point `Q` on segment `P0 -> P1` to each unselected node center `C` (`t = clamp(dot(C - P0, P1 - P0) / |P1 - P0|^2, 0, 1)`).
- Any node with `dist(Q, C) <= R_hit` is an intersection candidate; sort candidates ascending by `t` (exact chronological crossing order) and emit the first unvisited candidate.
- **Ignore-Current-Node Guard:** Never re-trigger the most recently accepted node while the finger stays inside or brushes out of its radius; ignore already-accepted nodes in the current round (no self-loop accidental errors).
- **Multi-Touch Guard:** `Gesture.Pan().maxPointers(1)` rejects secondary palm/finger contacts cleanly.
- **Sequence Geometry Guarantee:** Every curated/validated sequence enforces a minimum clearance margin (`>= 1.15 * R_hit`) from the straight/curved chord between consecutive sequence nodes `A -> B` to every other unselected node `X`, preventing accidental pass-through errors on natural traces.

---

## 9. Animation Choreography

All high-frequency visuals execute on the **Reanimated UI thread** with **zero per-frame React state updates**:

| Phase | Duration | Motion & SVG Technique | Reduced Motion Behaviour |
|---|---:|---|---|
| **Dormant Idle** | Continuous | 1 shared slow clock (`3600 ms` loop) with subtle phase-offset scale (`1.00–1.02`) on core dot | Static calm nodes |
| **Observation Segment (`i -> i+1`)** | `800 / 650 / 550 ms` (R1 / R2 / R3) | Single Reanimated `segmentProgress` (`0 -> 1`): quadratic Bézier `strokeDashoffset` reveals pink path behind travelling spark `(x(t), y(t))`; arrival triggers node scale pop (`1.0 -> 1.18 -> 1.0`), expanding pink ring, and musical note | Step-wise clean node & static line highlight at same rhythm, no flying spark |
| **Observation Hold** | `650 ms` | Full pink constellation rests steadily so player locks in the spatial gestalt | Same `650 ms` hold |
| **Memory Dissolution** | `850 ms` | Single `dissolveProgress` (`0 -> 1`): connections fade & thin out (`0 -> 0.55`), **18 bounded geometric pink dots/dashes** drift outward (`8–18 dp`) along precomputed tangent vectors and fade (`0.15 -> 1.0`), nodes transition back to dormant stone (`0.2 -> 0.7`). `echo_dissolve.mp3` triggered `220 ms` early and faded out at `850 ms`. | Smooth `450 ms` opacity cross-fade to dormant stone, zero particles |
| **Active Tracing** | `60–120 fps` | UI-thread `AnimatedPath` (`useAnimatedProps`) updates quadratic Bézier control point between last accepted node and magnetically adjusted pointer | Straight clean elastic line, instant node highlight |
| **Node Snap (Correct)** | `180 ms` | Tactile spring (`damping: 14, stiffness: 320`), pink halo ring expansion (`scale 0.8 -> 1.7, opacity 0.6 -> 0`) | Instant colour fill |
| **Round Error** | `1,050 ms` | Wrong node & segment turn Vermilion (`#D94A38`), `±5px` damped shake (`240 ms`), `echo_error.mp3`, fade to clear (`350 ms`) | Vermilion border tint (`600 ms`), no shake |
| **Round Success Awakening** | `1,100 ms` | Travelling highlight sweep along all committed edges + coordinated node pulse + 12 bounded Bauhaus pink/mustard sparkles + `echo_complete.mp3` | Soft synchronized highlight pulse (`600 ms`) |
| **Stage Completion** | Shared | Hand off to existing `<StageCompletionCelebration />` (28-particle `<ConfettiShower />` + 3 liquid-fill `<AnimatedRewardStar />`) | Handled natively by shared celebration |

---

## 10. Audio & Haptic Mapping

### 10.1 Audio Mapping (`soundController.ts` + `gameAudio.ts`)
| Gameplay Event | Semantic Event | Asset File | Calibrated Volume | Timing / Pooling Notes |
|---|---|---|---:|---|
| Node illuminates (observe & recall) | `echo_node` | `echo_node.mp3` | `0.60` | 3-voice polyphonic pool; `shouldCorrectPitch = false` + node pentatonic rate (`0.630–2.000`), graceful `1.0x` fallback |
| Constellation dissolves | `echo_dissolve` | `echo_dissolve.mp3` | `1.00` | Trigger `220 ms` before visual fade (compensates `239 ms` leading silence); `fadeOut(220 ms)` at end of dissolution |
| Wrong node selected | `echo_error` | `echo_error.mp3` | `0.46` | Plays once on round failure (`0 ms` leading silence) |
| Round sequence restored | `echo_complete` | `echo_complete.mp3` | `0.58` | Plays on round success; smoothly faded if followed by stage celebration |
| Header/CTA/Hint taps | `ui_tap` | `button_tap.mp3` | `0.30` | Existing `45 ms` throttle |
| Stage celebration & stars | `confetti_burst`, `star_filling`, `star_awarded` | Existing shared assets | Existing | Reused untouched inside `StageCompletionCelebration` |

### 10.2 Musical Pitch Fallback Policy
- During Phase 3 device QA on physical Android/iOS Expo Go, verify `player.shouldCorrectPitch = false` + `player.setPlaybackRate(rate)` audibly shifts pitch cleanly without metallic artifacts or latency spikes.
- Feature-flag via `ECHO_CONFIG.enableMusicalPitchShift = true`. If any platform exhibits artifacts or fails `setPlaybackRate`, `soundController.playPolyphonic` automatically catches and falls back to `rate = 1.0` without interrupting playback or requiring any new audio dependency.

### 10.3 Haptic Mapping (`gameHaptics.ts`)
| Gameplay Event | `gameHaptics` Event | Notes |
|---|---|---|
| Observation playback | None | Keeps observation calm and purely audiovisual |
| First recalled node | `selection` | Crisp initial lock-in |
| Each subsequent correct node | `light_impact` | Distinct tactile confirmation; fires once per logical commit |
| Incorrect node | `error` | Single notification haptic |
| Round completed | `success` | Celebrates restored echo |
| Stage completed / Earned stars | Existing `StageCompletionCelebration` | Reused verbatim (`success` + per-star `reward`) |

---

## 11. Difficulty & Scoring Rules

### 11.1 Configurable Round Tuning (`src/games/echo/config/echoConfig.ts`)
| Round | Sequence Length | Step Interval | Hold Duration | Dissolution | Difficulty Label |
|---:|---:|---:|---:|---:|---|
| 1 | `3` nodes | `800 ms` | `650 ms` | `850 ms` | Easy (serves as live tutorial) |
| 2 | `5` nodes | `650 ms` | `650 ms` | `850 ms` | Medium |
| 3 | `7` nodes | `550 ms` | `700 ms` | `850 ms` | Challenging |

*(Target total active session time: ~40–60 seconds; zero countdown timers.)*

### 11.2 Sequence Generation Strategy: Curated Validated Pool (MVP Recommendation)
Instead of maintaining cross-language PRNG parity between TypeScript and Python, MVP uses a **versioned curated pool of 6 hand-verified 3-round Echo challenges** (`echo_set_01` .. `echo_set_06`, `config_version = 1`), mirrored identically in TypeScript (`src/games/echo/config/challengePool.ts`) and Python (`apps/api/app/services/echo_validator.py`), validated by shared unit tests:
- **Round 1** of every challenge is a clear, open 3-node arc with zero edge crossings and generous inter-node clearance (`>= 1.15 * R_hit` from every non-target node).
- **Rounds 2 & 3** (lengths 5 and 7) guarantee: zero repeated nodes per round, zero consecutive edges passing through an unrelated node's hit circle, balanced spatial coverage across all three vertical bands, and varied geometric silhouettes (no trivial top-row sweeps).
- **Replayability:** Each new play picks the next challenge set cleanly (rotating sequentially via local counter or picking `challenge_id` from the pool), giving immediate variety on replays while keeping backend verification **100% deterministic, fast, and zero-round-trip at game start**.

### 11.3 Scoring, Accuracy & Star Mapping
Aligned directly with Rewire's canonical star thresholds (`score_to_stars` in `scoring.py` & `getStars` in `stageMeta.ts`):

| Successful Rounds (out of 3) | Earned Stars | Normalized Score | Stage 3 Unlocked? | XP & Cognitive Points |
|---:|---:|---:|---|---|
| **3 / 3** | **3 stars** | `100` | Yes | Full Stage 2 XP (`180`) + full cognitive points (`125` pts at `easy` `1.25x`) |
| **2 / 3** | **2 stars** | `67` | Yes | Existing formula: `round(180 * (0.5 + 0.5 * 0.67)) = 150 XP` + `2/3` cognitive points |
| **1 / 3** | **1 star** | `30` | Yes | Existing formula: `round(180 * (0.5 + 0.5 * 0.30)) = 117 XP` + `1/3` cognitive points |
| **0 / 3** | **0 stars** | `0` | **No** | `0 XP`, `0` cognitive pts, preserves prior personal best, shows Sad Noodle retry poster |

**Metric Definitions (Displayed on Result Poster):**
- **Echoes restored:** `${successfulRounds}/3`
- **Longest sequence:** `${longestSequence} nodes` (max length of any fully restored round; `0 nodes` if none)
- **Recall accuracy:** `Math.round((totalCorrectNodes / totalExpectedNodes) * 100)%`, where `totalExpectedNodes = 3 + 5 + 7 = 15` (so failing early on node 1 of Round 3 counts as `0/7`, never inflating accuracy).

### 11.4 6D Cognitive Metadata for `echo_001` (Stage 2)
Replaces `deduction_001` (`difficulty = "easy"`, `multiplier = 1.25`, `base_cognitive_points = 100`, `max_stars = 3`):
- `working_memory`: **`0.45`**
- `focus_attention`: **`0.30`**
- `logical_reasoning`: **`0.15`**
- `problem_solving`: **`0.10`**
- `critical_thinking`: **`0.00`**
- `creative_thinking`: **`0.00`**
*(Exact sum = `1.00`; keeps Chapter 1 balanced across all six dimensions while making Working Memory & Focus strongly felt right after Stage 1.)*

---

## 12. Proposed Frontend Architecture

Follows the exact `src/games/` structure established by `circuit.`:

```text
apps/mobile/src/games/
  core/
    types.ts                         # Add 'echo' to GameType
    gameSession.ts                   # Unchanged
    useGameSession.ts                # Unchanged
  shared/
    feedback/
      gameAudio.ts                   # Add echo_* semantic events & preloadEchoSounds()
      gameHaptics.ts                 # Unchanged
    components/
      GameHeader.tsx                 # Reused untouched (Home, STAGE 02, Hint ?, Mute)
      StageCompletionCelebration.tsx # Reused untouched (pass + 0-star Sad Noodle retry)
      AnimatedRewardStar.tsx         # Reused untouched
      ConfettiShower.tsx             # Reused untouched
  echo/
    index.ts                         # Barrel exports
    types.ts                         # Screen completion result + submission payload types
    config/
      echoConfig.ts                  # Tunable timings, hit/magnetic radii, pitch toggle
      constellationLayouts.ts        # 9-node normalized coordinates + projection + curve helper
      challengePool.ts               # Versioned curated pool (echo_set_01..06, v1)
    engine/
      types.ts                       # Pure domain types & discriminated round states
      validateSequence.ts            # Structural + non-intersection geometry validator
      hitDetection.ts                # Pure point & segment-to-circle intersection + magnetic math
      sequenceRecall.ts              # Pure round reducer (observe -> dissolve -> recall -> result)
      scoring.ts                     # Stars, normalizedScore, recallAccuracy, longestSequence
      __tests__/
        echoEngine.test.ts           # Pure engine, pool validator & scoring tests
        echoHitDetection.test.ts     # Fast swipe, multi-crossing, magnetic fairness tests
        echoLifecycle.test.ts        # 3-round progression, mixed outcomes, pause/stale-token tests
    hooks/
      useEchoPlayback.ts             # Cancellable playbackToken-guarded observation & dissolution runner
      useEchoGame.ts                 # Coordinates pure engine + useGameSession + audio/haptics
    components/
      EchoBoard.tsx                  # Responsive SVG canvas + GestureDetector + accessibility layer
      EchoNode.tsx                   # Memoized Bauhaus SVG tactile node (dormant/active/error/hover)
      EchoConnection.tsx             # Curved pink energy connection + travelling spark + success sweep
      EchoFingerTrail.tsx            # UI-thread elastic pink finger trail with magnetic pull
      EchoDissolution.tsx            # Single-clock 18-particle geometric dissolution overlay
      EchoRoundProgress.tsx          # Compact 3-round indicator + per-round recall dots
      EchoInstruction.tsx            # Single animated phase prompt ("Watch the signal.", etc.)
    EchoGameScreen.tsx               # Composes header, title, board, hint modal, skip/restart footer
```

---

## 13. Proposed Backend Architecture

Extends existing FastAPI progression without parallel routes or duplicate transaction logic:

1. **New Service: `apps/api/app/services/echo_validator.py`** (mirrors `circuit_validator.py`):
   - Holds canonical `ECHO_CHALLENGE_POOL` (`echo_set_01`..`echo_set_06`, `config_version = 1`) and 9 valid node IDs (`n0`..`n8`).
   - `validate_and_score_echo(challenge_id, config_version, rounds, elapsed_ms) -> EchoValidationOutcome`:
     - Validates `challenge_id` and `config_version` (rejects unknown/unsupported with `422` + machine-readable code).
     - Validates `elapsed_ms` bounds (`1_000..3_600_000` ms) and exact 3 rounds (`round_index` `0, 1, 2`, no duplicates, no missing rounds).
     - For each round, validates every submitted `recalled_nodes` element is a valid node ID (`n0..n8`), length `<= expected_length`, and replays prefix-by-prefix against the canonical expected sequence:
       - If every node matches and `len == expected_length` -> round succeeded (`correct_nodes = expected_length`).
       - If a mismatch occurs at index `k` -> round failed (`correct_nodes = k`; rejects submissions claiming extra nodes after the first wrong node).
       - If shorter than expected without a mismatch (abandoned mid-round) -> rejects malformed payload (`422`) or treats explicitly as incomplete failure.
     - Derives authoritatively: `successful_rounds`, `total_correct_nodes`, `total_expected_nodes`, `recall_accuracy_pct`, `longest_sequence`, `earned_stars` (`0|1|2|3`), and `normalized_score` (`0|30|67|100`).
     - Ignores any client-submitted score/stars/XP.
2. **Router & Schema Extension (`apps/api/app/schemas/progress.py` & `routers/progress.py`):**
   - Extend `CompleteStagePayload` with optional `echo: EchoSubmissionIn | None = None`.
   - When `payload.echo` is present: enforce `stage_number == 2`, run `validate_and_score_echo(...)`, override `effective_score = validated.normalized_score`, and pass into existing `record_stage_completion(...)` (which already handles atomic DB updates, `0`-star non-passing returns, XP, cognitive points ledger, streaks, snapshots, and achievements!).
3. **Catalog & Zero-Migration Legacy Alias (`cognitive_catalog.py` & `progression.py`):**
   - Update Stage 2 in `STAGE_CATALOG` (`exercise_id="echo_001"`, `title="echo."`, `subtitle="Every thought leaves a trace. Remember the path."`, `duration_label="1 min"`, `xp_reward=180`).
   - Update Stage 2 in `EXERCISE_METADATA_SEED` (`exercise_id="echo_001"`, new Working Memory + Focus weights) and add `"deduction_001": "echo_001"` to `LEGACY_EXERCISE_ID_ALIASES`.

---

## 14. API Contracts

### Request: `POST /progress/stages/2/complete`
```json
{
  "score": 67,
  "idempotency_key": "550e8400-e29b-41d4-a716-446655440000",
  "tz": "America/New_York",
  "echo": {
    "challenge_id": "echo_set_01",
    "config_version": 1,
    "elapsed_ms": 47200,
    "rounds": [
      { "round_index": 0, "recalled_nodes": ["n0", "n4", "n2"] },
      { "round_index": 1, "recalled_nodes": ["n3", "n1", "n5", "n7", "n6"] },
      { "round_index": 2, "recalled_nodes": ["n0", "n1", "n4", "n8"] }
    ]
  }
}
```

### Response: `200 OK` (`CompleteStageResponse` — unchanged!)
```json
{
  "stage_number": 2,
  "score": 67,
  "earned_stars": 2,
  "max_stars": 3,
  "points_earned": 150,
  "cognitive_points_earned": 83,
  "skill_contributions": [
    { "dimension": "working_memory", "name": "Working Memory", "points": 38 },
    { "dimension": "focus_attention", "name": "Focus & Attention", "points": 25 }
  ],
  "is_replay_without_gain": false,
  "newly_unlocked_achievements": [],
  "total_clarity_points": 270,
  "streak_days": 2,
  "clarity_score": 58,
  "mental_power_gain_pct": 16,
  "should_show_paywall": false
}
```

### Error Responses
- `403 Forbidden`: Unauthenticated or Pro-locked stage violation.
- `409 Conflict`: Same `idempotency_key` reused with a different stage or score.
- `422 Unprocessable Entity`: `{"detail": {"code": "invalid_challenge_id" | "invalid_config_version" | "invalid_round_count" | "duplicate_round_index" | "invalid_node_id" | "invalid_recall_sequence" | "invalid_elapsed_time", "message": "..."}}`.

---

## 15. Persistence & Idempotency Strategy

1. **Backend Atomic Idempotency (Already Built):**
   - `StageAttempt` has a partial unique index `ix_stage_attempts_user_idempotency` on `(user_id, idempotency_key)`.
   - Retrying the same `POST /progress/stages/2/complete` with the same `sessionId` as `idempotency_key` returns the cached `StageCompletionOutcome` with `already_processed=True` and **zero duplicate XP or cognitive points**.
   - **Zero-Star Idempotency Note:** Currently `record_stage_completion` returns early on `score == 0` without inserting a `StageAttempt`, which naturally awards `0 XP`, `0` stars, leaves `UserExerciseBest` untouched, and keeps Stage 3 locked.
2. **Client-Side Pending Submission Resilience (New in Phase 7):**
   - Before calling `completeStageApi(2, ...)`, persist the completed payload (keyed by `sessionId`) to `AsyncStorage` (`rewire:pending_stage_submissions:v1`).
   - Clear the entry once the API confirms `200 OK` (or `422`/`409` permanent rejection).
   - If the user is offline or the tunnel drops, display the local provisional completion poster (marked `isProvisional: true`) and automatically flush the pending queue the next time `loadTimeline()` succeeds on Home, guaranteed duplicate-free by `idempotency_key`.
3. **Database Schema Migrations:**
   - **None required.** Existing `stage_attempts`, `user_exercise_best`, `cognitive_point_ledger`, `cognitive_snapshots`, and `exercise_metadata` tables support `echo_001` cleanly.

---

## 16. File-by-File Implementation Plan

### Files to Create
- **Mobile Engine & Config:**
  - `apps/mobile/src/games/echo/types.ts`
  - `apps/mobile/src/games/echo/index.ts`
  - `apps/mobile/src/games/echo/config/echoConfig.ts`
  - `apps/mobile/src/games/echo/config/constellationLayouts.ts`
  - `apps/mobile/src/games/echo/config/challengePool.ts`
  - `apps/mobile/src/games/echo/engine/types.ts`
  - `apps/mobile/src/games/echo/engine/validateSequence.ts`
  - `apps/mobile/src/games/echo/engine/hitDetection.ts`
  - `apps/mobile/src/games/echo/engine/sequenceRecall.ts`
  - `apps/mobile/src/games/echo/engine/scoring.ts`
  - `apps/mobile/src/games/echo/engine/__tests__/echoEngine.test.ts`
  - `apps/mobile/src/games/echo/engine/__tests__/echoHitDetection.test.ts`
  - `apps/mobile/src/games/echo/engine/__tests__/echoLifecycle.test.ts`
- **Mobile UI & Hooks:**
  - `apps/mobile/src/games/echo/hooks/useEchoPlayback.ts`
  - `apps/mobile/src/games/echo/hooks/useEchoGame.ts`
  - `apps/mobile/src/games/echo/components/EchoNode.tsx`
  - `apps/mobile/src/games/echo/components/EchoConnection.tsx`
  - `apps/mobile/src/games/echo/components/EchoFingerTrail.tsx`
  - `apps/mobile/src/games/echo/components/EchoDissolution.tsx`
  - `apps/mobile/src/games/echo/components/EchoRoundProgress.tsx`
  - `apps/mobile/src/games/echo/components/EchoInstruction.tsx`
  - `apps/mobile/src/games/echo/components/EchoBoard.tsx`
  - `apps/mobile/src/games/echo/EchoGameScreen.tsx`
- **Backend:**
  - `apps/api/app/services/echo_validator.py`
  - `apps/api/tests/test_echo_game.py`

### Files to Modify
- `apps/mobile/app/_layout.tsx` — Wrap root in `<GestureHandlerRootView style={{ flex: 1 }}>`.
- `apps/mobile/src/features/awakening/types.ts` & `constants.ts` — Register `echo_node`, `echo_dissolve`, `echo_error`, `echo_complete` cues and calibrated volumes.
- `apps/mobile/src/lib/soundController.ts` — Add `preservePitch?: boolean` support + 3-voice `playPolyphonic()` helper.
- `apps/mobile/src/games/shared/feedback/gameAudio.ts` — Add Echo semantic sound events + `preloadEchoSounds()`.
- `apps/mobile/src/games/core/types.ts` — Add `'echo'` to `GameType`.
- `apps/mobile/src/store/onboardingStore.ts` — Add `echoTutorialDone` flag (`rewire:echo_tutorial_done:v1`).
- `apps/mobile/src/api/client.ts` & `apps/mobile/src/store/progressStore.ts` — Add `EchoSubmissionPayload` + offline pending-submission retry queue.
- `apps/mobile/app/exercise/[stageId].tsx` — Route `stageNumber === 2` to `<EchoGameScreen />` and map Echo results onto `<StageCompletionCelebration />` (passing & zero-star).
- `apps/mobile/src/exercises/catalog.ts` — Remove obsolete Stage 2 multiple-choice `EXERCISE_CATALOG[2]` rounds.
- `apps/mobile/src/features/journey/stageMeta.ts`, `StageIcon.tsx`, `app/welcome/preview.tsx` — Update Stage 2 to `echo.`, *"Remember the path."*, and custom SVG constellation icon.
- `apps/api/app/schemas/progress.py`, `routers/progress.py`, `services/cognitive_catalog.py`, `services/progression.py` — Add `EchoSubmissionIn`, invoke `validate_and_score_echo`, update Stage 2 metadata & `deduction_001 -> echo_001` alias.

### Files to Delete (Asset Hygiene)
- `apps/mobile/assets/sounds/echo_node.mp3:Zone.Identifier`
- `apps/mobile/assets/sounds/echo_dissolve.mp3:Zone.Identifier`
- `apps/mobile/assets/sounds/echo_error.mp3:Zone.Identifier`
- `apps/mobile/assets/sounds/echo_complete.mp3:Zone.Identifier`

---

## 17. Testing Strategy

1. **TypeScript Engine Unit Tests (`echoEngine.test.ts`):**
   - Validates all 6 curated challenge sets: exact lengths (3, 5, 7), zero repeated nodes, valid IDs, minimum chord clearance from unrelated nodes (`>= 1.15 * R_hit`).
   - Validates recall prefix matching, early failure lock, round completion, star calculation (`3/2/1/0`), recall accuracy (`correctNodes / 15`), and longest sequence calculation.
2. **Gesture & Geometry Unit Tests (`echoHitDetection.test.ts`):**
   - Point hits, boundary touches, fast-swipe segment-to-circle intersection skipping over empty space, multi-node crossing ordered chronologically by parameter `t`, duplicate-node suppression while inside current node, and magnetic proximity symmetry (confirming identical attraction for correct and incorrect unselected nodes).
3. **Lifecycle & Interruption Unit Tests (`echoLifecycle.test.ts`):**
   - Full 3-round progression across all-pass, mixed (`2/3`, `1/3`), and all-fail (`0/3`) runs.
   - Input rejection during `observing`, `holding_sequence`, `dissolving`, `round_success`, `round_failure`, and `paused`.
   - Pause/resume during observation restarts same round sequence cleanly; pause/resume during recall preserves accepted nodes; stale `playbackToken` callbacks are ignored after restart.
4. **Backend Unit & Live PostgreSQL Integration Tests (`apps/api/tests/test_echo_game.py`):**
   - Authoritative scoring for `3/3` (3 stars), `2/3` (2 stars), `1/3` (1 star), and `0/3` (0 stars -> `0 XP`, Stage 3 stays locked, existing best preserved).
   - Client score spoofing overridden by server; invalid `challenge_id`, `config_version`, duplicate/missing rounds, invalid node IDs, or extra nodes after an error return `422`.
   - Duplicate `idempotency_key` returns cached outcome without extra XP; conflicting `idempotency_key` returns `409`; Stage 2 skip unlocks Stage 3 cleanly; legacy `deduction_001` migration preserves existing user stats.
5. **Visual & Physical Device Verification:**
   - Headless mobile-viewport (`360x800`) screenshots + physical Expo Go device test across: dormant board, mid-observation spark, dissolution particles, active finger trail with magnetic pull, incorrect vermilion flash, round-complete constellation pulse, 1/2/3-star celebration, 0-star Sad Noodle retry, muted mode, and reduced motion.
   - TypeScript `tsc --noEmit` (`0` errors) and em/en dash check (`NO_DASHES_FOUND`).

---

## 18. Accessibility Considerations

- **Tap-to-Recall Parity:** Every node can be tapped individually instead of dragged continuously, supporting one-handed play, switch/assistive touch users, and Expo Web mouse clicks.
- **Reduced Motion (`useReducedMotion()`):** Disables resting node breathing, flying sparks, dissolution particles, error shakes, and confetti while keeping crisp sequence order visibility via step-wise highlights.
- **Non-Colour Feedback:** Active/recalled nodes change scale, inner dot contrast, outer ring thickness, and connect via solid strokes; wrong nodes show a distinct state label (*"Echo lost."*) alongside vermilion tinting; round progress uses distinct checkmark / cross / active indicators.
- **Global Mute:** Fully playable muted with visual & haptic cues intact.
- **Screen-Reader Considerations & Honest Limitation:** Each node exposes `accessibilityLabel="Node 1"`..`"Node 9"` and live region announcements announce phase changes (*"Watch the signal"*, *"Recreate the echo"*, *"Perfect echo"*). However, because spatial sequence observation relies on visual location and pitch, full non-visual VoiceOver/TalkBack playability is **not** achieved in MVP (would require an optional spoken-coordinate accessibility mode in a future iteration); this limitation will be documented transparently.

---

## 19. Phased Implementation Checklist

### Phase 0 — Repository Audit & Reuse Analysis *(Completed in this plan)*
- **Status:** Complete. All files, dependencies, audio envelopes, and backend contracts verified.

### Phase 1 — Asset Hygiene, Audio Polyphony & Pure Echo Domain Engine
- **Objective:** Clean `:Zone.Identifier` sidecars, add polyphonic pitch-capable audio + Echo cues, build zero-dependency TypeScript Echo engine and curated pool.
- **Affected Files:** `assets/sounds/echo_*.mp3:Zone.Identifier` (delete), `awakening/{types,constants}.ts`, `soundController.ts`, `gameAudio.ts`, `games/core/types.ts`, `games/echo/{types,config/*,engine/*}.ts`.
- **Dependencies:** None.
- **Tasks:** Remove 4 sidecar files; register 4 `echo_*` cues with calibrated gains; add 3-voice `playPolyphonic()` with `shouldCorrectPitch = false` fallback; author 9-node layout, 6 validated 3-round challenges, hit detection, round reducer, and scoring; write 3 TS test suites.
- **Acceptance Criteria:** `tsc --noEmit` passes; all Echo engine, hit-detection, and lifecycle tests pass; every curated challenge passes geometric non-intersection validation.
- **Risks:** Pitch shift unsupported on some Android ExoPlayer builds -> mitigated by runtime fallback to `1.0x`.
- **Estimated Effort:** 2.5–3 hours.

### Phase 2 — Game Screen Shell, Constellation Layout & Tactile SVG Nodes
- **Objective:** Build responsive non-scrolling Echo screen reusing `GameHeader`, plus `EchoNode`, `EchoRoundProgress`, `EchoInstruction`, and static `EchoBoard`.
- **Affected Files:** `games/echo/components/{EchoNode,EchoRoundProgress,EchoInstruction,EchoBoard}.tsx`, `EchoGameScreen.tsx`.
- **Dependencies:** Phase 1.
- **Tasks:** Render Bauhaus background instrumentation, 9 memoized tactile SVG nodes using shared projection math, round pills, recall progress dots, dynamic prompt, and Hint `?` modal + Skip stage footer.
- **Acceptance Criteria:** Zero scroll and zero overflow on `360x800` and tall modern phones; all 9 touch targets `>= 56 dp` with zero overlap.
- **Risks:** Small-screen vertical squeeze -> mitigated by deriving `boardSize` from `min(availWidth, availHeight * 0.54)`.
- **Estimated Effort:** 2–2.5 hours.

### Phase 3 — Observation Playback, Musical Melody & Memory Dissolution
- **Objective:** Bring the pink signal to life during observation and craft the signature particle dissolution transition.
- **Affected Files:** `games/echo/hooks/useEchoPlayback.ts`, `components/{EchoConnection,EchoDissolution}.tsx`.
- **Dependencies:** Phases 1–2.
- **Tasks:** Implement `playbackToken`-guarded choreography; animate curved SVG paths and travelling pink spark; trigger pentatonic `echo_node` notes on arrival; hold `650 ms`; trigger `echo_dissolve` `220 ms` early and animate 18 bounded dissolution particles + smooth `fadeOut`; honour reduced motion.
- **Acceptance Criteria:** Zero residual path clues after dissolution; input stays strictly locked until dissolution finishes; restarting or backgrounding mid-playback cleanly cancels stale callbacks.
- **Risks:** `echo_dissolve.mp3` quietness (`-23.3 dB` peak) -> mitigated by `1.00` gain and `-220 ms` lead offset.
- **Estimated Effort:** 2.5–3 hours.

### Phase 4 — Continuous Finger Tracing, Magnetic Snapping & Tap Parity
- **Objective:** Implement silky UI-thread finger tracing with fair magnetic attraction, segment-intersection hit detection, and tap-to-select parity.
- **Affected Files:** `apps/mobile/app/_layout.tsx` (`GestureHandlerRootView`), `games/echo/components/EchoFingerTrail.tsx`, `EchoBoard.tsx`, `hooks/useEchoGame.ts`.
- **Dependencies:** Phases 2–3.
- **Tasks:** Mount `GestureHandlerRootView` at root; build `Gesture.Pan()` worklet keeping pointer coords in shared values; compute symmetrical magnetic bend on UI thread; bridge committed node IDs via segment-circle intersection; retract elastic tail on finger lift while retaining committed path; wire tap fallback and correct/incorrect visual + audio + haptic feedback.
- **Acceptance Criteria:** Fast swipes never skip nodes; lifting finger preserves progress and allows resuming or tapping; magnetic pull never leaks the correct node; `0` per-frame React re-renders during drag.
- **Risks:** Expo Web gesture quirks -> mitigated by unified pointer/tap fallback on web.
- **Estimated Effort:** 3–3.5 hours.

### Phase 5 — Three-Round Progression, Interruption Handling & Result Aggregation
- **Objective:** Complete full 3-round loop, round-complete constellation awakening pulse, non-punitive error advance, and pause/background recovery.
- **Affected Files:** `games/echo/hooks/useEchoGame.ts`, `EchoGameScreen.tsx`, `store/onboardingStore.ts`.
- **Dependencies:** Phases 3–4.
- **Tasks:** Wire `R1 -> R2 -> R3` transitions; implement coordinated constellation pulse + sparkles on round success; advance cleanly after round failure; handle `AppState` backgrounding (restart interrupted observation on resume; preserve recall progress on resume); persist `echoTutorialDone`; compute final stage metrics.
- **Acceptance Criteria:** Mixed outcomes (`3/3`, `2/3`, `1/3`, `0/3`) always terminate cleanly once per session; backgrounding never corrupts round state or elapsed timer.
- **Risks:** Race between round-end timer and Skip/Home tap -> mitigated by `playbackToken` cancellation on exit.
- **Estimated Effort:** 1.5–2 hours.

### Phase 6 — Shared Celebration, Zero-Star Retry & Journey Map Integration
- **Objective:** Wire Stage 2 into `exercise/[stageId].tsx`, reuse `StageCompletionCelebration`, update Journey Map metadata & constellation icon, and remove obsolete Stage 2 MCQ rounds.
- **Affected Files:** `app/exercise/[stageId].tsx`, `src/exercises/catalog.ts`, `src/features/journey/{stageMeta.ts,components/StageIcon.tsx}`, `app/welcome/preview.tsx`.
- **Dependencies:** Phase 5.
- **Tasks:** Dispatch `stageNumber === 2` to `<EchoGameScreen />`; build `StageCompletionContract` with Echo copy (*"You brought the memory to life."* / *"Every memory starts somewhere."*) and metrics (*Echoes restored*, *Longest sequence*, *Recall accuracy*); render pink-constellation SVG icon on Stage 2 map node; remove `EXERCISE_CATALOG[2]`.
- **Acceptance Criteria:** Passing (`1–3` stars) shows shared confetti + liquid stars + Unlock Stage 3; failing (`0` stars) shows Sad Noodle retry with `0 XP` and keeps Stage 3 locked; Continue advances cleanly to Stage 3 (existing First-Principles exercise until Stage 3 `impulse.` ships).
- **Risks:** Stage 3 still uses existing scenario renderer -> verified valid route `/exercise/3` already works cleanly.
- **Estimated Effort:** 1.5 hours.

### Phase 7 — FastAPI Authoritative Validation, Pending Sync & Backend Tests
- **Objective:** Implement server-side Echo verification, zero-migration `deduction_001 -> echo_001` aliasing, client pending-submission persistence, and backend tests.
- **Affected Files:** `apps/api/app/services/echo_validator.py`, `schemas/progress.py`, `routers/progress.py`, `services/{cognitive_catalog,progression}.py`, `tests/test_echo_game.py`, `apps/mobile/src/api/client.ts`, `store/progressStore.ts`.
- **Dependencies:** Phase 1 (shared pool spec) & Phase 6.
- **Tasks:** Implement `echo_validator.py`; extend `CompleteStagePayload` with `echo`; update Stage 2 catalog & 6D weights; add `deduction_001 -> echo_001` alias; add AsyncStorage pending-submission retry queue in `progressStore`; write comprehensive FastAPI unit & live PostgreSQL integration tests.
- **Acceptance Criteria:** Server overrides spoofed scores, rejects malformed sequences (`422`), enforces idempotency (`200` cached / `409` conflict), preserves existing user DB history, and all backend tests pass.
- **Risks:** Pool drift between TS and Python -> mitigated by automated fixture parity check.
- **Estimated Effort:** 2.5–3 hours.

### Phase 8 — Polish, Device QA & Visual Verification
- **Objective:** Inspect real mobile-viewport renders and physical Expo Go gesture/audio feel, tune timings/radii, verify accessibility, and finalize documentation.
- **Affected Files:** Tuning in `echoConfig.ts` / `constants.ts`, update `docs/implementation-plans/ECHO_IMPLEMENTATION_PLAN.md` verification record.
- **Dependencies:** Phases 1–7.
- **Tasks:** Run full TS + Python test suites; visually inspect screenshots across all game states (dormant, observing, dissolving, tracing, error, success, 3-star celebration, 0-star retry); verify physical-device pitch shifting, haptics, mute, reduced motion, and Circuit regression check.
- **Acceptance Criteria:** Zero layout overflow on `360x800`, smooth gesture tracking on phone, zero Circuit regressions, zero em/en dashes in UI strings.
- **Estimated Effort:** 2 hours.

---

## 20. Effort Estimates

| Scope Tier | Included Phases | Estimated Effort | Suggested Milestone Grouping |
|---|---|---:|---|
| **Minimum Shippable MVP** | Phases 1–7 (with uniform node pitch fallback & crisp dissolution) | **~14–16 hours** | **Milestone A (Phases 1 + 2):** Engine, pool, shell, nodes<br>**Milestone B (Phases 3 + 4 + 5):** Playback, dissolution, tracing, 3-round loop<br>**Milestone C (Phases 6 + 7 + 8):** Shared celebration, map, FastAPI validator, QA |
| **Fully Polished Release** | All Phases 1–8 (polyphonic pentatonic audio, tuned magnetic curve, particle dissolution, offline retry queue, full visual + device QA) | **~17–19 hours** | Same 3 clean, testable milestones |

---

## 21. Risks & Mitigation Strategies

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| `GestureDetector` unresponsive on Android because `GestureHandlerRootView` is missing in `app/_layout.tsx` | High if missed | Critical | Add `<GestureHandlerRootView style={{ flex: 1 }}>` in `app/_layout.tsx` as the very first step of Phase 4 and test on Android Expo Go. |
| `expo-audio` pitch shift (`shouldCorrectPitch = false`) sounds distorted or unsupported on a specific mobile OS version | Medium | Medium | Wrap rate/pitch calls in `try/catch`, clamp rates inside `[0.63, 2.00]`, keep a single boolean switch (`enableMusicalPitchShift`) with instant clean fallback to `1.0x`. |
| `echo_dissolve.mp3` (`-23.3 dB` max, `239 ms` leading silence, `6.02s` length) sounds inaudible or bleeds into recall | High if uncalibrated | Medium | Set calibrated gain to `1.00`, trigger `220 ms` early, and call `fadeOut(220 ms)` when visual dissolution ends at `850 ms`. |
| Fast swipes skip over a target node between gesture events | Medium | High | Use segment-to-circle intersection (`hitDetection.ts`) sorted chronologically by `t` instead of point-in-circle checks alone. |
| Accidental error when tracing between two distant nodes passes through an unrelated node | Medium | High | Enforce `>= 1.15 * R_hit` chord clearance in `validateSequence.ts` across all 6 curated challenge sets. |
| Reanimated SVG path updates causing JS-thread jank on lower-end Android phones over Expo Go | Medium | High | Keep active pointer coordinates and elastic trail `d` path string strictly inside UI-thread worklets (`useAnimatedProps`); use 1 shared clock for dissolution particles; memoize all 9 `<EchoNode />` components. |
| Existing DB accounts (`deduction_001`) breaking on Stage 2 rename | Medium | High | Add `"deduction_001": "echo_001"` to `LEGACY_EXERCISE_ID_ALIASES` so `seed_reference_tables` migrates all FKs atomically without losing stars or XP. |

---

## 22. MVP vs. Optional Enhancements

| Feature | MVP (Stage 2 Launch) | Deferred Post-MVP / Pro Variants |
|---|---|---|
| 9-node curated organic constellation | Included | Multiple unlockable constellation layouts |
| 3 escalating rounds (3, 5, 7 nodes) | Included | Adaptive difficulty / endless streak mode |
| Continuous finger tracing + discrete tap parity | Included | Multi-touch / two-path tracing |
| Symmetrical magnetic snapping & living pink trail | Included | Custom trail themes |
| Pentatonic 3-voice `echo_node` melody (with `1.0x` fallback) | Included | WebAudio/native DSP synthesizer, continuous drag hum (`echo_trace.mp3`) |
| 18-particle dissolution + `echo_dissolve.mp3` sync | Included | Physics-based particle collisions |
| Curated 6-challenge versioned pool + authoritative FastAPI validation | Included | Server-issued ephemeral challenge tokens (`POST /stages/2/start`) |
| Shared celebration, Sad Noodle 0-star retry, Home/Hint/Skip | Included | Reverse-order recall, moving nodes, distractor sparks (Pro Stage variants) |

---

## 23. Acceptance Criteria

- [ ] Stage 2 launches `echo.` from the Journey Map and `Continue` after Stage 1 (preserving auth & Pro gates).
- [ ] Exactly 3 configurable rounds (`3`, `5`, `7` nodes) over 9 stable, organically placed non-overlapping nodes.
- [ ] Pink signal visibly travels along curved pathways between nodes with synchronized musical notes.
- [ ] Constellation cleanly dissolves (`echo_dissolve.mp3` + particles) with zero residual visual hints before recall unlocks.
- [ ] Both continuous finger tracing and discrete node tapping work smoothly; fast swipes never miss crossed nodes.
- [ ] Magnetic snapping feels tactile and treats all unselected candidate nodes symmetrically (never leaks the answer).
- [ ] Lifting the finger retracts only the temporary elastic segment while preserving committed connections.
- [ ] Incorrect node ends only the current round gracefully (vermilion feedback + `echo_error.mp3` + non-punitive copy) and advances cleanly.
- [ ] Successful round plays constellation awakening pulse + `echo_complete.mp3` + *"Perfect echo."*
- [ ] Scoring awards 3/2/1/0 stars accurately; 0/3 shows Sad Noodle retry (`0 XP`) and does **not** unlock Stage 3.
- [ ] Shared `StageCompletionCelebration`, `ConfettiShower`, `AnimatedRewardStar`, `GameHeader` (Home + Hint `?` + Mute), and Skip stage are reused without duplication.
- [ ] Stage 2 Journey Map displays `echo.`, *"Remember the path."*, and a pink constellation icon; Continue routes cleanly to Stage 3.
- [ ] FastAPI authoritatively validates Echo submissions, overrides spoofed client scores, rejects malformed payloads (`422`), enforces idempotency (`200`/`409`), and preserves legacy `deduction_001` history.
- [ ] `circuit.` (Stage 1), reduced-motion mode, global mute, and `360x800` responsive layout all pass verification with zero regressions.

---

## 24. Outstanding Decisions Requiring Approval

Before starting Phase 1 implementation, please confirm these 4 quick choices (recommended defaults are marked):

1. **Sequence Source for MVP:**  
   - *(Recommended)* **Curated pool of 6 validated 3-round challenges** mirrored in TS + Python (zero extra network round-trip on start, 100% deterministic backend validation, guaranteed non-overlapping geometry).  
   - *Alternative:* Add a new `POST /progress/stages/2/start` endpoint that issues a server-generated seed before each play.
2. **Stage 2 Title & Difficulty Curve:**  
   - *(Recommended)* Keep rounds at **3 -> 5 -> 7 nodes** (`800 ms / 650 ms / 550 ms`), configurable in `echoConfig.ts` if Round 3 feels slightly tight during phone testing (can easily tune to `3 -> 5 -> 6` or `600 ms` in Phase 8).
3. **Skip Stage on Echo:**  
   - *(Recommended)* Include the same subtle **Skip stage** button (unlocks Stage 3 with 0 XP / 0 stars, keeps `echo.` replayable) alongside the **Home** button and **Hint (`?`)** modal for consistency with `circuit.`.
4. **Milestone Execution Cadence:**  
   - *(Recommended)* Execute in **3 milestones** — **Milestone A (Phases 1 + 2)**, **Milestone B (Phases 3 + 4 + 5)**, **Milestone C (Phases 6 + 7 + 8)** — with automated tests and visual checks at each checkpoint.

---

## 25. Final Implementation & Verification Record

### Implemented Deliverables
- **Milestone A (`b454a5d`):** Removed 4 `:Zone.Identifier` audio sidecars, added 3-voice polyphonic pentatonic audio (`shouldCorrectPitch = false` with graceful `1.0x` fallback) and `ffprobe`-calibrated gains (`echo_node`, `echo_dissolve`, `echo_error`, `echo_complete`), built pure TypeScript Echo engine (`src/games/echo/engine/`) + 9-node organic layout + 6 curated geometry-validated 3-round challenges, and built responsive Bauhaus SVG constellation shell (`EchoBoard`, `EchoNode`, `EchoRoundProgress`, `EchoInstruction`, `EchoGameScreen`).
- **Milestone B (`72c31bc`):** Wrapped root layout in `<GestureHandlerRootView>`, added persistent `echoTutorialDone`, built curved pink pathways + travelling spark + constellation awakening pulse (`EchoConnection`), 18-particle dissolution (`EchoDissolution`), UI-thread elastic finger trail (`EchoFingerTrail`), continuous segment-to-circle tracing + symmetrical magnetic snapping + tap parity (`EchoBoard`), and deterministic `playbackToken`-guarded 3-round orchestration + AppState/Hint pause recovery (`useEchoGame`).
- **Milestone C:** Wired Stage 2 (`echo.`) into `app/exercise/[stageId].tsx` reusing `StageCompletionCelebration` (both 1–3 star celebration and 0-star Sad Noodle retry), removed legacy `EXERCISE_CATALOG[2]` MCQ rounds, updated Journey Map (`echo.`, custom SVG constellation `StageIcon`, `stageMeta.ts`, `welcome/preview.tsx`), added `AsyncStorage` pending-submission retry queue in `progressStore`, implemented FastAPI `apps/api/app/services/echo_validator.py` + `CompleteStagePayload.echo` validation, updated Stage 2 6D cognitive weights (`echo_001`), and added atomic FK-safe `deduction_001 -> echo_001` migration alias.

### Verified Test & Visual QA Results
- **TypeScript (`tsc --noEmit`):** Passed with `0` errors.
- **Mobile Unit Tests (`24/24` passed):** `EchoEngine` (5/5), `EchoHitDetection` (4/4), `EchoLifecycle` (4/4), `CircuitEngine` (8/8), `GameSession` (3/3).
- **Backend Unit & Live PostgreSQL Integration Tests (`18/18` passed):** `test_echo_game.py` + `test_circuit_game.py` + `test_cognitive_progression.py`.
- **Headless Chromium `360x800` Visual QA:** Verified zero runtime errors (`RUNTIME_ERRORS: []`) and zero horizontal overflow (`scrollWidth = 360`) across observation (`Watch the signal.` with curved pink paths), Hint `?` pause modal (`Paused.`), clean dissolution into recall (`Recreate the echo.` with zero residual clues), and interactive Round 1 completion (`Perfect echo.` with Cobalt `✓ 1` pill, 3 pink recall pips, glowing reconstructed path, and Bauhaus sparkles).
- **UI Typography Hygiene:** `NO_DASHES_FOUND` across all Echo and Stage 2 mobile files.
