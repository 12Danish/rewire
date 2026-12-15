# rewire. — Performance, Animation, Memory & Asset Audit

**Audit Date:** 2026-12-15  
**Measurement Status:** Asset binary sizes, image dimensions, and audio bitrates/durations were **directly measured**. Runtime FPS, cold-start milliseconds, JS/UI thread frame timings, native heap RSS, and final compressed APK size are **static inspection assessments only** (no physical release APK was built or profiled during this audit — see `AUD-028`).

---

## 1. Startup & Loading Analysis

### Cold-Start Sequence (`apps/mobile/app/_layout.tsx`)
1. `useFonts` loads 4 `@expo-google-fonts/inter` weights (`400`, `500`, `600`, `700`).
2. `useEffect` launches `Promise.all([hydrateAuth(), hydrateOnboarding()])` concurrently — good parallelisation (`AsyncStorage.multiGet` batches 6 keys into 1 bridge call).
3. Root layout blocks on `if (!fontsLoaded || !authHydrated || !onboardingHydrated) return <ActivityIndicator />`.

### Identified Bottlenecks
- **`AUD-006` (High — Unbounded Cold-Start Block for Returning Users):** `authStore.hydrate()` calls `fetchMe(saved)` (`GET /auth/me`) without a timeout (`client.ts:312`), blocking the entire app on a spinner if the network is slow or offline, and then calling `clearToken()` on failure.
- **`AUD-011` (Medium — Eager 20-Player Audio Preload Before Intro Starts):** `useIntroAudio.ts:25-31` calls `soundController.preloadAll()`, instantiating **all 20 `AudioPlayer` objects** (including Circuit, Echo, Confetti, and Star SFX!) before setting `ready = true` (capped by a `1200ms` timeout). Likewise, `home.tsx:69` calls `soundController.preloadAll()` on mount.
  - **Safe Fix:** Preload only the 9 intro cues in `useIntroAudio` and only `['button_tap', 'exercise_complete', 'cta_arrive']` on `home.tsx`—letting `gameAudio.preloadCircuitSounds()` and `gameAudio.preloadEchoSounds()` load game SFX when entering each game (they already exist!).

---

## 2. React Rendering Analysis

### What Is Already Done Well
- Zustand selectors across all screens are fine-grained (`useAuthStore((s) => s.user)`), avoiding full-store subscriptions.
- `GameHUD` (`src/games/shared/components/GameHUD.tsx`) isolates its 500ms timer state inside a `React.memo` leaf so timer ticks **never** re-render `CircuitBoard` or `CircuitTile`.
- `CircuitTile`, `EchoBoard`, and `ConfettiPiece` use `React.memo`.
- `JourneyCanvas` memoizes `computeJourneyLayout` and guards `onLayoutComputed` with a structural signature string (`JourneyCanvas.tsx:111-116`).

### Identified Rendering Issues
- **`AUD-020` (Medium — Scroll-Driven Full-Screen Re-renders in `home.tsx`):** `JourneyMapScreen` (`apps/mobile/app/(main)/home.tsx:62, 188-190`) calls `setScrollY(event.nativeEvent.contentOffset.y)` every `32ms` while scrolling, solely to compute a boolean `showReturnButton`. This re-renders `JourneyMapScreen` and re-evaluates child props continuously during every scroll gesture.
  - **Fix:** Store `scrollY` in a `useRef` and only call `setShowReturnButton(nextBool)` when the boolean flips (`prev !== next`) — drops scroll-time React renders from ~30/sec to `0` except at threshold crossings!
- **`AUD-020` (Low — Static `Dimensions.get('window')` in `ConfettiShower.tsx:140`):** Should use `useWindowDimensions()` for consistency with responsive layout utilities.

---

## 3. Animation & Gesture Performance (Static Assessment)

### Strengths
- **Circuit (`CircuitBoard.tsx`, `CircuitTile.tsx`):** Single shared Reanimated `flowClock` drives all energized wire pulse dashes and inter-tile bridges; cumulative `rotationDeg` shared value handles rapid clockwise multi-taps cleanly on the UI thread without logical-state desync.
- **Echo (`EchoBoard.tsx`):** Entire continuous finger trace (`Gesture.Pan()`), segment-to-circle hit detection, and symmetrical magnetic pull run on the **UI thread** via Reanimated worklets (`flatCoords`, `recalledMask`), crossing to JS (`scheduleOnRN`) only when a node hit or hover index changes.
- **Confetti (`ConfettiShower.tsx`):** Strictly bounded to 28 particles on 1 shared clock and unmounts completely after `durationMs + 120ms`.
- **Accessibility:** `useReducedMotion()` is respected across Awakening, Journey Map, Circuit, Echo, Confetti, and AnimatedRewardStar.

### Identified Animation Concerns
- **`AUD-016` (Medium — Background & Hidden-Tab Infinite `withRepeat(-1)` Loops):**
  - `JourneyPath.tsx:92` (`FrontierEnergyPulse`), `StageNodeButton.tsx:71-94` (idle pulse + sonar ring), `NoodleCompanion.tsx:57-64` (bob), `JourneyMilestone.tsx:69-76`, `CircuitBoard.tsx:76-80` (`flowClock`), and `EchoBoard.tsx:134-138` (`ambientClock`) run infinite `withRepeat(-1)` animations without pausing when the app enters background (`AppState !== 'active'`) or when the Path tab is occluded by the Stats tab or Exercise screens.
  - On lower-end Android devices, keeping Path tab animations ticking behind active game screens adds unnecessary UI-thread work and battery drain.
  - **Fix (P2):** Gate infinite loops with `useIsFocused()` (Expo Router / React Navigation) and `AppState` active state (`cancelAnimation` when unfocused/backgrounded).
- **Awakening Timeline (`useAwakeningTimeline.ts:88-136`):** Drives `elapsedMs.value` via JS-thread `requestAnimationFrame` (`~60Hz` JS->UI shared-value updates over 13 seconds), with a sensible `64ms` delta clamp and AppState pause. Acceptable because it runs once on first launch and terminates cleanly at `13000ms` (do **not** rewrite before release).

---

## 4. Audio & Memory Lifecycle Audit

### Strengths
- `SoundController` (`src/lib/soundController.ts`) reuses persistent `AudioPlayer` instances (never creates a new player per tap), throttles rapid clicks (`minIntervalMs`: 45ms tile rotate, 35ms echo node), and caps `echo_node` polyphony at 3 round-robin voices.
- `useEchoGame.ts` tracks every `setTimeout` in `timersRef`, cancels Reanimated shared values, and cleans up on unmount & `AppState` backgrounding.

### Identified Lifecycle Leaks / Inefficiencies
- **`AUD-015` (Medium — Uncancelled `igniteTimer` in `useCircuitGame.ts:124-130`):** `igniteTimer` (`setTimeout(..., 220)`) is not saved in a ref and is not cleared on unmount cleanup (`useCircuitGame.ts:76-80`). Leaving within 220ms of solving plays `bulb_activate` sound and fires success haptic on the destination screen.
- **`AUD-011` (Medium — 23 Resident Native Audio Players Never Disposed):** `SoundController` retains up to 20 single-shot + 3 polyphonic `AudioPlayer` instances indefinitely (`dispose()` is never called). While total MP3 size is only `1.52 MB` compressed, decoded native audio buffers + ExoPlayer instances on low-RAM Android devices (~2–3 GB RAM) consume unnecessary native heap if all 20 are eagerly instantiated at launch.

---

## 5. Network & Database Performance

### Mobile API Client (`apps/mobile/src/api/client.ts` & `progressStore.ts`)
- **Strengths:** Core Circuit & Echo gameplay runs 100% locally with zero per-move network calls; `timelineInFlight` / `statsInFlight` / `inFlightGuestSync` deduplicate concurrent fetches; `AsyncStorage` pending submission queue (`PENDING_SUBMISSIONS_KEY`) prevents losing completed attempts on network drop.
- **Inefficiencies:**
  - `AUD-006`: Zero request timeouts in `apiFetch`.
  - `completeStage` (`progressStore.ts:265-268`) triggers `Promise.all([fetchTimelineApi, fetchStatsApi])` immediately after `POST /complete`, and then returning to `home.tsx` triggers `useFocusEffect -> loadTimeline()` again (1 redundant `GET /progress/timeline` call right after completing a stage). Low impact on MVP; easily mitigated with a 5s staleness check in P2.

### Backend & PostgreSQL (`apps/api/app/`)
- **`AUD-009` (High):** Synchronous `stripe.checkout.Session.create/retrieve` inside `async def` handlers blocks uvicorn's event loop during Stripe HTTP RTT.
- **`AUD-013` (Medium):** `GET /progress/stats` (`progress.py:434-557`) executes `seed_reference_tables`, loads 5 tables (`StageAttempt`, `UserExerciseBest`, `CognitivePointLedger`, `CognitiveSnapshot`, `UserAchievement`), writes snapshots/achievements, and runs `await db.commit()` on **every** Stats tab focus. Also `stage_attempts` has an index on `user_id` alone rather than composite `(user_id, completed_at)`.
- **`AUD-008` (Medium/High):** `create_async_engine(..., echo=settings.debug)` defaults to `echo=True`, serializing and printing every SQL statement to stdout.

---

## 6. Measured Asset Inventory & APK Size Optimisation

### Exact Measured Asset Sizes (`apps/mobile/assets/`)

#### Images (`6,922,993 bytes` / `6.60 MB`)
| File | Size | Dimensions | References | Status / Opportunity |
|---|---:|---:|---:|---|
| `map-bg.png` | **2,232,306 B (2.18 MB)** | `941x1672` | 0 code imports (1 comment) | **UNUSED — Safe removal saves 2.18 MB raw** (`AUD-012`) |
| `journey-map-background.png` | 1,643,819 B (1.61 MB) | `750x1333` | 1 (`JourneyBackground.tsx`) | Active — WebP/lossy PNG compression est. ~70–80% smaller (~300–450 KB) |
| `confident-noodle.png` | 906,597 B (885.3 KB) | `1254x1254` | 1 (`exercise/[stageId].tsx`) | Oversized (renders ≤260dp) — Resize to `640x640` + compress -> ~150–250 KB |
| `sad-noodle.png` | 876,256 B (855.7 KB) | `1254x1254` | 1 (`StageCompletionCelebration.tsx`) | Oversized (renders ≤186dp) — Resize to `640x640` + compress -> ~150–250 KB |
| `noodle-celebrate.png` | 313,292 B (305.9 KB) | `640x640` | 2 | Well-sized (`640x640`) |
| `noodle-idle.png` | 301,427 B (294.4 KB) | `640x640` | 1 | Well-sized (`640x640`) |
| `noodle-jump.png` | 291,160 B (284.3 KB) | `640x640` | 1 | Well-sized (`640x640`) |
| `noodle-crouch.png` | 270,010 B (263.7 KB) | `640x640` | 1 | Well-sized (`640x640`) |
| `noodle.jpg` | 87,948 B (85.9 KB) | `1024x1024` | 2 (`NoodleBadge.tsx`, `app.json`) | Compact; usable for app icon source |
| `confident-noodle.png:Zone.Identifier` | 89 B | metadata | 0 | **Remove (`AUD-010`)** |
| `sad-noodle.png:Zone.Identifier` | 89 B | metadata | 0 | **Remove (`AUD-010`)** |

#### Audio (`1,591,812 bytes` / `1.52 MB` — 20 MP3 files)
All 20 MP3s are encoded at **192–201 kbps**:
- Largest files: `natural_ignite.mp3` (`189.0 KB`, 8.04s), `echo_dissolve.mp3` (`141.8 KB`, 6.02s), `echo_complete.mp3` (`118.7 KB`, 5.04s), `bulb_activate.mp3` / `confetti_burst.mp3` / `exercise_complete.mp3` / `noodle_pop.mp3` / `star_fill.mp3` (`95.1 KB` each, 4.03s).
- **Note:** Re-encoding SFX to 96–128 kbps mono could trim ~600 KB raw, **but** Awakening (`TIMELINE_MS.NEURAL_AUDIO_START`) and Echo (`dissolveAudioLeadMs`) are calibrated against the exact measured leading silence of these MP3 files! Re-encoding MP3s risks shifting MP3 encoder delay frames and breaking audio-visual sync -> **Defer to Group D (Do NOT touch before release)**.

> **Raw vs. APK Size Caveat:** PNGs and MP3s are already compressed formats, so removing unused `map-bg.png` (2.18 MB) and resizing/compressing the two `1254x1254` PNGs + `journey-map-background.png` translates almost 1:1 into final APK download size reduction (~3.5–4.5 MB estimated; must be verified on an actual release APK build).

---

## 7. Prioritised Optimisation Backlog

### Group A — Safe, High-Value Improvements (Do Before APK)
1. **Remove unused `map-bg.png` (2.18 MB) & `:Zone.Identifier` files (`AUD-010`, `AUD-012`)** — Zero runtime risk; verified 0 imports; fixes Windows/Android packaging hazard and drops ~2.18 MB raw asset bloat.
2. **Scope `SoundController` preloading per feature (`AUD-011`)** — Preload only 9 intro cues in `useIntroAudio.ts` and 3 map cues in `home.tsx`. Effort: 15 min. Risk: Very low. Cuts launch `AudioPlayer` allocations by 55%.
3. **Clear `igniteTimer` on unmount in `useCircuitGame.ts` (`AUD-015`)** — Store timer in a ref and clear in cleanup. Effort: 5 min. Risk: Very low.
4. **Replace `scrollY` state updates in `home.tsx` with ref + boolean toggle (`AUD-020`)** — Eliminates ~30 renders/sec during Journey Map scrolling. Effort: 10 min. Risk: Very low.

### Group B — Moderate-Risk Improvements (Optional Pre-Release / Targeted QA)
1. **Resize `confident-noodle.png` & `sad-noodle.png` from `1254x1254` to `640x640` and convert `journey-map-background.png` to compressed WebP/PNG (`AUD-012`)** — Saves ~2.3–2.6 MB raw; requires visual spot-check on Journey Map, Celebration, and 8x Teaser screens.
2. **Wrap synchronous Stripe calls in `asyncio.to_thread` (`AUD-009`)** — Unblocks FastAPI event loop during checkouts; requires checkout smoke test.

### Group C — High-Risk Architectural Improvements (Defer Post-Release)
1. **Pause all infinite `withRepeat` loops via `useIsFocused()` + `AppState` (`AUD-016`)** — Touches 6 animated components; verify animation resume state carefully.
2. **Refactor `GET /progress/stats` to read-only queries + background/write-time snapshot maintenance (`AUD-013`)** — Touches cognitive snapshot & backfill logic.
3. **Add SQL atomic increment & `IntegrityError` recovery for concurrent stage submissions (`AUD-019`)**.

### Group D — Not Worth Changing Before Release (Leave Untouched!)
- **Re-encoding MP3 files:** Risks breaking calibrated leading-silence sync in Awakening (`192ms`) and Echo (`239ms`) for < 600 KB savings.
- **Rewriting `useAwakeningTimeline.ts` JS `requestAnimationFrame` loop:** Runs once on first launch, already smooth and AppState-aware; rewriting risks breaking choreographed audio/pose timing.
- **Splitting `progression.py` (1,078 LoC) or `progress.py` (696 LoC) (`AUD-029`):** Working, well-tested, cohesive for current MVP scope.
- **Adding React Query / Redux / custom caching layers:** Zustand stores already handle in-flight deduplication cleanly.

---

## 8. Recommended Physical-Device Profiling Protocol (Post-Build)

Once the standalone release APK is built (Hermes enabled, `__DEV__ === false`), measure on a mid-range physical Android device (e.g., 4–6 GB RAM, Android 12+):
1. **Cold Start:** `adb shell am start -W com.rewire.app/.MainActivity` (record `TotalTime` across 5 cold kills).
2. **Frame Stability:** Enable Android Developer Options -> *Profile HWUI rendering (On screen as bars)* during Awakening, Circuit rapid tapping, Echo tracing/dissolution, and Confetti celebration; confirm bars stay below 16.6ms (60fps).
3. **Memory Stability Across 5 Repeated Loops:** Run `adb shell dumpsys meminfo com.rewire.app | grep "TOTAL PSS"` before and after 5 consecutive `Home -> Circuit -> Home -> Echo -> Stats -> Home` cycles to verify flat PSS/native heap.
4. **APK Footprint:** Compare uncompressed vs. compressed `.apk` size (`ls -lh` + Android Studio APK Analyzer or `unzip -l`).
