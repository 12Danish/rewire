# rewire. — Journey Map UI/UX Redesign Architecture & Verification

**Branch:** `feat/awakening-onboarding`  
**Screens Updated:** [home.tsx](file:///home/danish/rewire/apps/mobile/app/(main)/home.tsx), [preview.tsx](file:///home/danish/rewire/apps/mobile/app/welcome/preview.tsx)  
**Feature Module:** [apps/mobile/src/features/journey/](file:///home/danish/rewire/apps/mobile/src/features/journey/index.ts)

---

## 1. Existing Implementation Audit & Issues Solved

Prior to this redesign, the journey map suffered from five structural and visual flaws:

1. **Broken SVG Road Geometry:** The winding S-curve was drawn with a hardcoded `viewBox="0 0 320 730"` path (`M 160 40 ... 160 650`) decoupled from React Native Flexbox row spacing (`gap: spacing.xl`). As a result, the road stopped short of Stage 5 and drifted off node centers across screen widths.
2. **Oversized Header & Overlapping Chrome:** A tall Cobalt status card pushed Stage 1 down the initial viewport, while floating Expo/system chrome visually crowded top-right badges.
3. **Flat Node Styling & Generic Icons:** Every stage shared identical flat circles with generic play/check/lock icons, bulky bordered label cards, and faint floating stars above every node regardless of unlock state.
4. **Disconnected Companion Placement:** Noodle was pinned inside a static row slot with a rectangular bordered card and repetitive `"Stage X is up!"` text.
5. **No Illustrated Environment or Tap Preview:** The map sat on plain flat cream with no environmental depth, and tapping an active stage immediately jumped screens without context.

---

## 2. Design & Art Direction Decisions

- **Contemporary Bauhaus Editorial + Monument Valley Environmental Path:** Preserved the exact **rewire.** typography (`Inter`, lowercase `rewire.` wordmark) and palette (`#F5F0E6` Warm Cream, `#171717` Ink, `#243BC5` Cobalt Blue, `#E5B94B` Mustard Yellow, `#D94A38` Vermilion Red, `#E5DFD2` Warm Stone, `#FA6394` Noodle Pink) while introducing an illustrated landscape.
- **Preserved Product & Backend Logic:** Zero changes to PostgreSQL tables, FastAPI endpoints, exercise routes (`/exercise/[stageId]`), guest sync, or the Stage 3 `$29` Stripe Lifetime Pro paywall trigger. Star display thresholds in [stageMeta.ts](file:///home/danish/rewire/apps/mobile/src/features/journey/stageMeta.ts) use `<= 30%` (1 star), `31%–74%` (2 stars), and `>= 75%` (3 stars), surfaced with animated star bursts in [StarRewardBurst.tsx](file:///home/danish/rewire/apps/mobile/src/components/StarRewardBurst.tsx) across completion and preview screens.

---

## 3. Illustrated Background Strategy

- **Source & Mobile Asset:** Generated optimized `750×1333` lossless RGB asset [journey-map-background.png](file:///home/danish/rewire/apps/mobile/assets/images/journey-map-background.png) (`1.6 MB`) from [map-bg.png](file:///home/danish/rewire/apps/mobile/assets/images/map-bg.png) (`941×1672`, exact aspect ratio `941 / 1672 ≈ 0.5628`), removing the stray Windows metadata file.
- **Zero-Seam Continuous Scroll Composition ([JourneyBackground.tsx](file:///home/danish/rewire/apps/mobile/src/features/journey/components/JourneyBackground.tsx)):**
  - Sampled top sky pixels of `map-bg.png` (`#FCE9D8`) become `colors.map.sky`, used as the base canvas fill and `ScrollView` backdrop.
  - Because a 5-stage winding path (`canvasHeight ≈ 838px` at `390px` width) is taller than a `16:9` illustration (`bgHeight ≈ 693px`), the artwork anchors cleanly toward the lower terrain (`bgTop = Math.max(0, canvasHeight - bgHeight)`).
  - Above `bgTop`, subtle vector extension clouds (`#FBF5EC`) and a `44px` vertical SVG linear-gradient feather (`#FCE9D8` -> transparent) merge the sky invisibly with zero horizontal seam.
  - At the bottom edge (`canvasHeight - 32`), a matching `32px` SVG bottom feather gently melts foreground hills into the base `#FCE9D8` sky above the Guest Save Card or bottom tab bar.
  - All background layers have `pointerEvents="none"` so touches are never intercepted.

---

## 4. Single-Source-of-Truth Coordinate System & Road Geometry

Implemented in [journeyLayout.ts](file:///home/danish/rewire/apps/mobile/src/features/journey/journeyLayout.ts):

- **Responsive World Width:** `contentWidth = Math.max(300, Math.min(availableWidth, 480))`, centered horizontally so tablets/Expo Web desktop keep authentic mobile proportions.
- **Landmark-Aware Stage Coordinates (`(cx, cy)`):**
  - Horizontal ratios (`[0.62, 0.42, 0.70, 0.30, 0.50]`, cycling for additional stages `6+`) wind across the landscape while leaving the **Brain Observatory** (upper-left), **Mustard Sun** (upper-right), **Monument Valley Arches & Yellow Stairs** (lower-mid-right), and **Three-Arch Colonnade** (lower-left) visible and unobstructed.
  - Vertical spacing (`topPad = 84`, `rowGap = 156`, `milestoneExtraGap = 14`, `bottomPad = 136`) comfortably frames 2–3 stages in a mobile viewport and derives `canvasHeight` directly from the final node's coordinate.
- **Exact Center-to-Center Cubic Bézier Segments:**
  - Every segment `i` connects `nodes[i].(cx, cy)` to `nodes[i+1].(cx, cy)` using vertical-tangent cubic Béziers (`cp1 = (x0, y0 + 0.48*dy)`, `cp2 = (x1, y1 - 0.48*dy)`), guaranteeing `C1` continuity across all stages and terminating strictly inside Stage 5's center.
  - Precomputes segment arc lengths (`length`) and 24-point samples for accurate `strokeDashoffset` progress animations.
- **Fixed Circular Anchor Offset:** In [StageNodeButton.tsx](file:///home/danish/rewire/apps/mobile/src/features/journey/components/StageNodeButton.tsx) and [JourneyMilestone.tsx](file:///home/danish/rewire/apps/mobile/src/features/journey/components/JourneyMilestone.tsx), each node's circular face starts at a constant `NODE_BUTTON_TOP_OFFSET = 36` inside its wrapper (`top = cy - (36 + radius)`), guaranteeing the circle's geometric center never shifts off the SVG road regardless of stars, `"START"` pills, or label height.

---

## 5. Layering & Component Architecture

From back to front inside [JourneyCanvas.tsx](file:///home/danish/rewire/apps/mobile/src/features/journey/components/JourneyCanvas.tsx):

| Layer | Component | Purpose |
|---|---|---|
| **Header (Pinned)** | [JourneyHeader.tsx](file:///home/danish/rewire/apps/mobile/src/features/journey/components/JourneyHeader.tsx) | Compact `rewire.` bar outside `ScrollView` with XP, streak, `FREE`/`PRO` badge, and inline `Settings` button (no overlapping floaters) |
| **Chapter Strip** | [ChapterProgressBanner.tsx](file:///home/danish/rewire/apps/mobile/src/features/journey/components/ChapterProgressBanner.tsx) | Compact `CHAPTER 01 · THE AWAKENING` progress bar with real completion count |
| **Layers 1–3** | [JourneyBackground.tsx](file:///home/danish/rewire/apps/mobile/src/features/journey/components/JourneyBackground.tsx) | `#FCE9D8` base, upper cloud extension, `journey-map-background.png`, top/bottom soft SVG feathers (`pointerEvents="none"`) |
| **Layers 4–5** | [JourneyPath.tsx](file:///home/danish/rewire/apps/mobile/src/features/journey/components/JourneyPath.tsx) | Continuous stone road (`#EAE2D5` + `#D4CABC` outline + cream dashes), `#FA6394` pink completed segments (`strokeDashoffset` draw), and frontier `#FF3B7F` energy pulse |
| **Layers 6–7** | [StageNodeButton.tsx](file:///home/danish/rewire/apps/mobile/src/features/journey/components/StageNodeButton.tsx), [JourneyMilestone.tsx](file:///home/danish/rewire/apps/mobile/src/features/journey/components/JourneyMilestone.tsx), [StageStars.tsx](file:///home/danish/rewire/apps/mobile/src/features/journey/components/StageStars.tsx), [StageLabel.tsx](file:///home/danish/rewire/apps/mobile/src/features/journey/components/StageLabel.tsx), [StageIcon.tsx](file:///home/danish/rewire/apps/mobile/src/features/journey/components/StageIcon.tsx) | Raised 3D depth buttons (`#243BC5` completed, `#E5B94B` current with pulse + `"START"` pill, `#E5DFD2` locked with shake feedback, distinct `PRO`-badged buttons, `84px` Stage 5 Summit destination), earned stars only on completed stages, concise halo-backed labels (`Signal.`, `Deduction.`, `First Principles.`, `Steelman.`, `Consequences.`) |
| **Layer 8** | [NoodleCompanion.tsx](file:///home/danish/rewire/apps/mobile/src/features/journey/components/NoodleCompanion.tsx) | Transparent Noodle placed on the open opposite side of the active stage with SVG-tailed contextual speech bubble (`"Ready for the next one?"`, etc.) |
| **Layer 9 & Sheet** | [JourneyCanvas.tsx](file:///home/danish/rewire/apps/mobile/src/features/journey/components/JourneyCanvas.tsx), [StagePreviewSheet.tsx](file:///home/danish/rewire/apps/mobile/src/features/journey/components/StagePreviewSheet.tsx) | Temporary `+XP` celebration burst + non-blocking ~2.4s progression sequence via `pendingCelebration` in [progressStore.ts](file:///home/danish/rewire/apps/mobile/src/store/progressStore.ts); spring bottom sheet with swipe-down `PanResponder`, backdrop tap, Android `onRequestClose`, duration/XP metadata, and state-aware CTA |

---

## 6. Accessibility & Reduced Motion

- Every animated component (`JourneyPath`, `StageNodeButton`, `JourneyMilestone`, `StageStars`, `NoodleCompanion`, `StagePreviewSheet`, `JourneyCanvas`) checks React Native Reanimated's `useReducedMotion()`. When enabled, all states render immediately in their resolved positions with zero continuous pulsing, floating, or shaking.
- Translucent warm cream label halos (`colors.map.labelHalo`, `rgba(252, 244, 234, 0.88)`) guarantee sharp Ink (`#171717`) and Cobalt (`#243BC5`) contrast over colored hills and arches.
- Interactive elements include explicit `accessibilityRole="button"` and descriptive `accessibilityLabel` metadata with comfortable `hitSlop={10}`.

---

## 7. Verification & Screenshot Inspection Results

1. **TypeScript Static Check:** `npm --prefix apps/mobile run typecheck` (`tsc --noEmit`) passed with **0 errors**.
2. **Expo Web Production Bundle:** `cd apps/mobile && npx expo export -p web` succeeded (`2,857` modules, `43` assets including `journey-map-background.png`, `20` web route bundles; temporary `apps/mobile/dist` cleaned up afterwards).
3. **Rendered Headless Chromium Visual QA (`390×844` & narrow Android `360×800`, 0 console errors):**
   - Confirmed zero text overflow in the 2-tier [ChapterProgressBanner.tsx](file:///home/danish/rewire/apps/mobile/src/features/journey/components/ChapterProgressBanner.tsx) (`CHAPTER 01`, star pill, stage count, `"The Awakening"`).
   - Placed non-Noodle stage labels (`Stage 01 Signal.`, `Stage 03 First Principles.`, `Stage 04 · PRO Steelman.`) beside their buttons (`labelSide = 'left' | 'right'`) with `rowGap = 174`, keeping the sweeping Noodle-pink completed path unobstructed.
   - Verified the 1.5s auto-appearing [GuestSaveSheet.tsx](file:///home/danish/rewire/apps/mobile/src/features/journey/components/GuestSaveSheet.tsx) modal and [StagePreviewSheet.tsx](file:///home/danish/rewire/apps/mobile/src/features/journey/components/StagePreviewSheet.tsx) star-rating display on `360×800`, then tightened `GuestSaveSheet` CTA row layout so all actions fit cleanly without bottom clipping.

---

## 8. Remaining Scope / Limitations

- Native iOS and Android gesture-feel, Expo Audio timing, and haptics on physical devices remain ready for interactive testing in **Expo Go** alongside the running FastAPI + Postgres stack.
- Interactive `pendingCelebration` end-to-end replay after completing Stage 1 -> returning to `/(main)/home` requires an authenticated session in Expo Go / Simulator.
