# rewire. — Stage 1: Circuit Game Implementation

## 1. Objective

Replace the existing Stage 1 exercise with a premium, interactive, mobile-first circuit connection puzzle called:

**circuit.**

Tagline:

"Every connection counts."

The game should be inspired by spatial reasoning, mental rotation and goal-directed planning tasks, while presenting these cognitive demands through an enjoyable and visually distinctive touchscreen game.

This must not feel like a multiple-choice assessment, questionnaire or traditional educational exercise.

The experience should feel like a polished commercial mobile game, with tactile interactions, responsive animations, electrical effects, satisfying sound design and a memorable completion sequence.

Stage 1 is particularly important because it is the first meaningful gameplay experience after the cinematic onboarding.

The user should immediately understand what to do and experience a satisfying moment of accomplishment within approximately the first minute of opening rewire.

Prioritise visual quality, interaction quality, reliability and simplicity over unnecessary feature complexity.

## 2. Repository audit

Before implementation, inspect the existing repository and understand:

- React Native and Expo application architecture.
- Expo Router navigation.
- Existing exercise screens and exercise registry.
- Existing Stage 1 implementation.
- Guest onboarding and authentication flow.
- Journey map implementation.
- Stage progression and unlocking logic.
- XP and star-rating calculations.
- FastAPI endpoints.
- SQLAlchemy models and database relationships.
- Existing exercise submission contracts.
- Guest progress persistence and synchronisation.
- Audio management infrastructure.
- Haptic feedback infrastructure.
- Existing animation utilities.
- Existing Noodle mascot assets.
- Existing theme tokens and typography.
- Current dependency versions.

Read:

- `docs/BLUEPRINT.md`
- `docs/BRAND_DESIGN_SYSTEM.md`
- Existing onboarding implementation documentation.
- Existing journey map redesign documentation.
- Other relevant architectural documentation.

Create an implementation plan in:

`docs/implementation-plans/CIRCUIT_IMPLEMENTATION_PLAN.md`

Record implementation decisions, affected components, data contracts, testing requirements and architectural trade-offs.

Proceed with implementation after completing the audit and plan.

Do not unnecessarily rewrite functioning infrastructure.

## 3. Core gameplay

Stage 1 must contain exactly one medium-difficulty circuit puzzle.

Do not implement multiple rounds, question sequences or a compulsory countdown.

The player is presented with a 4×4 grid of circuit tiles.

The board contains:

- One fixed power-source tile.
- One fixed destination tile containing a light bulb.
- Rotatable straight-wire tiles.
- Rotatable curved-wire tiles.
- Optional branching-wire tiles if they improve the puzzle.
- A mixture of connected and disconnected pathways.

The objective is to rotate the intermediate tiles until a continuous valid electrical connection exists between the power source and the destination bulb.

The power source must occupy an actual starting tile within the board.

The light bulb must occupy an actual destination tile within the board.

Neither terminal should float outside the board.

The source and destination should be positioned at visually meaningful locations, preferably opposite corners.

Both terminal tiles must be fixed and non-rotatable.

The source should always appear energised.

The destination bulb should initially appear switched off.

Whenever a valid electrical pathway is created, electricity must visibly travel through the connected wires.

When the electrical connection reaches the destination, the bulb must turn on.

The puzzle is complete when the destination is electrically reachable from the source through valid matching connections.

Disconnected decorative branches do not need to be connected unless explicitly required by the puzzle definition.

## 4. Puzzle difficulty and first-time experience

Use one carefully curated medium-difficulty puzzle for the initial Stage 1 experience.

Do not rely entirely on random generation for the first-time experience.

Design a board that:

- Is guaranteed to be solvable.
- Is not already solved.
- Has an understandable starting configuration.
- Provides opportunities for immediate partial electrical connections.
- Requires meaningful observation and spatial reasoning.
- Does not require excessive trial and error.
- Can reasonably be completed in approximately 20–45 seconds after the player understands the controls.

Treat this duration as a usability target, not a compulsory time limit.

Aim for approximately 7–12 necessary tile rotations as an initial difficulty target.

Validate the actual minimum solution cost using an appropriate solver or exhaustive search over the curated puzzle's relevant states.

Do not assume that the number of scramble rotations equals the minimum solution cost.

Ensure that alternative valid solutions are handled correctly.

The player must never encounter an unsolvable puzzle.

The architecture should support additional curated or procedurally generated puzzles later, without requiring a rewrite of the game engine.

However, implementing a large procedural puzzle generator is not required for this initial stage.

## 5. Scientific and product positioning

The game is research-inspired, drawing on:

- Spatial reasoning.
- Mental rotation.
- Goal-directed planning.
- Visual problem-solving.

Relevant foundational research includes Shepard and Metzler's mental rotation work and planning paradigms such as the Tower of London.

Do not claim that this specific game is scientifically validated to improve intelligence, IQ, general cognitive ability or real-world reasoning.

Use accurate language such as:

"Challenge your spatial reasoning."

"Find the connection."

"Think ahead. Make every move count."

The experience should communicate independent thinking through gameplay rather than through long educational explanations.

## 6. Visual identity

Follow the existing rewire. Contemporary Bauhaus Editorial design system.

Use the established brand tokens:

- Warm Cream: #F5F0E6.
- Near-white Surface: #FAF7EF.
- Ink: #171717.
- Cobalt Blue: #243BC5.
- Mustard Yellow: #E5B94B.
- Vermilion: #D94A38.
- Warm Stone: #E5DFD2.
- Border: #D8D3C8.
- Noodle Pink: sample or reuse the existing mascot colour token.

Use the existing typography and lowercase naming convention.

The visual identity should combine:

- Bauhaus geometry.
- Physical puzzle pieces.
- Vintage electrical instrumentation.
- Modern premium mobile game interactions.
- Minimal editorial typography.

Avoid:

- Generic dashboard cards.
- Excessive black borders.
- Neon cyberpunk aesthetics.
- Dark gaming backgrounds.
- Heavy gradients.
- Photorealistic wires.
- Glassmorphism.
- Excessive visual clutter.
- Generic emoji-based artwork.
- Unnecessary instructional text.

The board itself should be the primary visual focal point.

## 7. Game screen composition

Create a clean, responsive game screen with the following hierarchy.

### Header

Include:

- Back or exit control.
- Stage number.
- Sound control using the existing global sound preference.
- Optional pause control if appropriate.

Respect device safe areas.

Avoid floating controls that overlap gameplay.

### Game title

Display:

"circuit."

Supporting copy:

"Every connection counts."

Keep the title compact enough to preserve space for the puzzle.

### Gameplay HUD

Display a compact row containing:

- Move count.
- Elapsed time.
- Optional connection status.

The timer should count upwards.

There should be no compulsory countdown or time-pressure failure state.

The player should be encouraged to think rather than rush.

Avoid unnecessary XP counters, star predictions or other distracting information during gameplay.

### Puzzle board

Position the board centrally.

The board should occupy most of the available horizontal width while maintaining comfortable margins.

Use responsive tile sizing derived from the available screen dimensions.

All tiles should be square.

Use consistent gaps between tiles.

Ensure the board remains fully visible on typical mobile screens.

Avoid requiring scrolling during the core puzzle interaction.

### Instruction area

Display one concise instruction:

"Tap to rotate. Connect the power source to the bulb."

Use a small rotation icon or animated demonstration.

Provide a restart control below the board.

Restart should require confirmation only when meaningful progress would otherwise be lost.

## 8. First-time interactive tutorial

Do not introduce a lengthy tutorial modal.

Teach the mechanic through the actual board.

On first entry:

1. Briefly highlight the source tile.
2. Show electricity flowing into its initial connected pathway.
3. Highlight one nearby rotatable tile.
4. Display a subtle animated finger or rotation indicator.
5. Show the instruction "Tap to rotate."
6. Allow the player to interact immediately.
7. When the player successfully creates a new connection, provide immediate visual, audio and haptic feedback.
8. Remove the tutorial indicator once the interaction has been understood.

Do not automatically solve the entire puzzle.

Do not require the player to read several screens before interacting.

The first meaningful interaction should be available within approximately two seconds of entering the game.

Ensure that tutorial overlays do not block unrelated valid tile interactions.

Persist tutorial completion using the existing local preference infrastructure if appropriate.

## 9. Premium tactile tile design

Every circuit tile should feel like a small physical game piece.

Each tile should contain:

- A softly rounded square face.
- A subtle border.
- A solid offset bottom layer creating depth.
- A carefully designed circuit-wire illustration.
- Clearly visible connection ports at the tile edges.

Use solid-colour depth rather than heavy drop shadows.

Inactive tiles should use warm stone or near-white surfaces.

Electrically active tiles should receive a subtle mustard-tinted surface treatment.

The active electrical wire should remain the strongest indicator of connectivity.

Do not rely on tile background colour alone.

The visual wire paths should connect cleanly to adjacent tiles.

Where tile gaps exist, render aligned connector bridges or use an appropriate board-level overlay so electricity does not appear to jump across empty space.

The overall board should resemble a beautifully designed physical electrical puzzle.

## 10. Magnetic tile rotation

When a user taps a rotatable tile, its wire orientation must rotate clockwise by exactly 90 degrees.

The interaction must feel magnetic and mechanical.

Implement the following animation:

1. Tile compresses slightly when pressed.
2. Tile begins rotating.
3. Rotation moves smoothly towards the next 90-degree position.
4. The tile exhibits a restrained magnetic snap or spring settle.
5. The tile returns to its resting scale.

Use React Native Reanimated shared values and animated transforms.

Use spring or carefully tuned timing animations.

The rotation should generally complete in approximately 140–220 milliseconds.

Treat this as a tuning target rather than a strict duration.

Do not use long animations that make the game feel sluggish.

Keep the tile face and board layout stable while rotating the internal wire illustration, unless rotating the entire physical piece produces a better result.

Do not allow the board geometry to shift.

### Rapid interaction handling

Handle rapid taps correctly.

Maintain a deterministic logical orientation for every tile.

Ensure that:

- Repeated taps are not accidentally lost.
- Move counts correspond to accepted rotations.
- Animation state never becomes the source of truth for game logic.
- Rotations do not produce fractional logical orientations.
- Connectivity does not disagree with the visible final tile orientation.

Either queue accepted rotations or retarget the animation safely.

Do not allow stale animation callbacks to overwrite newer game state.

Avoid unnecessary React re-renders during animation frames.

## 11. Rotation sound and haptic feedback

Every accepted tile rotation should produce:

- A short, dry mechanical click.
- A light selection or impact haptic.

The sound should resemble a magnetic puzzle piece snapping into position.

Avoid loud electronic beeps.

Inspect the existing sound assets and audio infrastructure.

Reuse an appropriate existing sound if one is available.

Otherwise, support an additional asset such as:

`apps/mobile/assets/sounds/tile_rotate.mp3`

Do not assume that this file already exists.

Preload frequently used gameplay sounds before interaction.

Do not recreate audio players for every tile rotation.

Ensure rapid interactions do not cause excessive overlapping sounds.

Use the existing global sound preference.

Respect platform capabilities and user accessibility preferences.

Haptic feedback should degrade gracefully on unsupported devices and Expo Web.

When a fixed source or destination tile is tapped, do not count a move.

Optionally provide a restrained fixed-tile feedback animation.

## 12. Electrical source tile

The source tile must be visually distinctive.

Design it as a small power generator or electrical terminal.

Use:

- A cobalt blue circular core.
- A mustard or cream lightning symbol.
- A subtle surrounding ring.
- Clearly visible outgoing connection ports.

The source should always appear powered.

It should have a restrained idle animation, such as a subtle pulse.

The source tile must be fixed.

Electricity should only propagate through valid connections matching the source's defined output ports.

Do not illuminate disconnected neighbouring tiles simply because they are adjacent.

The source should communicate the starting point without requiring additional explanatory text.

## 13. Circuit wire artwork

Render the circuit wires using SVG paths.

Support at least:

- Straight wires.
- Curved elbow wires.
- Optional T-junctions.

Represent ports using a consistent direction system:

- North.
- East.
- South.
- West.

Each tile type should have canonical port definitions.

Derive its rotated ports from its logical orientation.

Use rounded stroke caps and smooth joins.

Curved wires should have natural, clean quarter-turn geometry.

The wires should visually resemble conductive pathways.

Inactive wires should use muted stone or grey.

Active wires should use rich mustard yellow with a lighter electrical highlight.

Use a layered stroke treatment:

- Outer conductive track.
- Inner active electrical line.
- Optional travelling energy highlight.

Do not use raster images for every possible tile orientation.

Keep wire geometry reusable and data-driven.

## 14. Live electrical propagation

This is one of the most important visual features of the game.

Electricity must visibly flow from the source through every currently valid connected pathway.

Do not simply recolour the entire connected network yellow.

The user must be able to see electrical energy travelling along the wires.

### Electrical visual layers

For an energised wire, render:

1. A stable mustard-yellow conductive path.
2. A brighter pale-yellow or cream inner highlight.
3. Small travelling pulses or streaks moving along the actual wire geometry.

The energy should travel in the direction of propagation from the source.

For curved tiles, the electrical pulses must follow the curved wire path.

They must not travel diagonally through the tile or ignore its geometry.

For branching tiles, electricity should propagate along each valid outgoing branch.

Use restrained glow effects where appropriate.

The electrical effect should feel warm and premium, not like excessive neon lighting.

### Activation behaviour

Whenever the player creates a new valid connection:

- Animate electricity entering the newly connected tile.
- Reveal its active wire progressively.
- Continue propagation into any newly reachable downstream tiles.
- Play a subtle electrical connection sound when appropriate.
- Provide a slightly stronger haptic than an ordinary tile rotation.

When a valid connection is broken:

- Stop electrical flow in disconnected sections.
- Return those wires to their inactive appearance.
- Use a brief fade or energy dissipation animation.

The logical connectivity result must always determine which paths are energised.

Animations must never incorrectly suggest that a disconnected path is powered.

### Performance requirements

Use efficient SVG and Reanimated techniques.

Possible approaches include:

- Animated stroke dash offsets.
- Precomputed path lengths.
- Shared animation clocks.
- Small travelling pulse overlays.
- Cached path geometry.
- Precomputed direction and distance information.

Choose the approach best supported by the installed dependency versions.

Avoid creating a separate JavaScript timer for every wire or electrical particle.

Avoid updating React state on every animation frame.

Avoid running expensive graph traversal on every animation frame.

Recompute electrical connectivity only when the logical board changes.

## 15. Destination bulb tile

The destination tile must contain a recognisable light bulb.

Create the bulb as a custom SVG illustration consistent with the brand.

### Off state

The bulb should initially have:

- A muted warm-grey glass shape.
- A visible inactive filament.
- A small metallic base.
- No surrounding light rays.
- No illumination.

It should be immediately obvious that the bulb is switched off.

### On state

When electricity successfully reaches the bulb:

1. A visible yellow pulse enters the destination tile.
2. The filament illuminates.
3. The bulb fills with warm mustard or pale golden light.
4. A restrained glow expands around the bulb.
5. Short geometric light rays appear.
6. The bulb performs a subtle scale-and-settle animation.
7. A satisfying electrical activation sound plays.
8. A success haptic confirms completion.

The moment should feel like the player has physically brought something to life.

Do not immediately replace the board with a result screen before the user sees the bulb illuminate.

Hold the completed board briefly so the player can appreciate the result.

Reuse `natural_ignite.mp3` if it suits the electrical completion moment.

Do not replay the onboarding cinematic.

## 16. Game logic architecture

Separate the puzzle engine from React Native rendering.

The core circuit engine must be implemented as pure, deterministic TypeScript.

It should not depend on:

- React components.
- React Native.
- SVG.
- Reanimated.
- Audio players.
- Navigation.
- Network requests.
- Global UI state.

Define appropriate typed models for:

- Direction.
- Tile type.
- Tile orientation.
- Tile position.
- Tile ports.
- Puzzle definition.
- Board state.
- Electrical connectivity.
- Game session.
- Game result.

Use immutable logical state updates.

Represent orientations as integer quarter-turn values from 0 to 3.

Implement pure functions for:

- Rotating a tile.
- Resolving rotated ports.
- Finding neighbouring tiles.
- Validating reciprocal port connections.
- Traversing the electrical network.
- Identifying energised tiles.
- Identifying energised edges.
- Computing propagation distances.
- Determining whether the destination is reachable.
- Detecting puzzle completion.
- Calculating accepted move counts.
- Validating puzzle definitions.

Use breadth-first search or another appropriate graph traversal algorithm.

A connection is valid only when two neighbouring tiles expose reciprocal ports.

Prevent connections across board boundaries.

Handle cycles and branching paths correctly.

The traversal must terminate safely even when cycles exist.

The engine should return sufficient connectivity information for the visual renderer to animate electrical flow accurately.

## 17. Puzzle definition and validation

Store the first puzzle as a versioned data definition rather than embedding the board inside JSX.

Include:

- Puzzle ID.
- Puzzle version.
- Board dimensions.
- Tile definitions.
- Initial orientations.
- Fixed tile positions.
- Source position.
- Destination position.
- Difficulty designation.
- Reference solution or validated solution metadata.
- Scoring configuration.

The same puzzle definition should produce the same initial board.

Ensure the backend can identify the exact puzzle version associated with a submitted result.

Provide automated validation confirming that:

- The source exists.
- The destination exists.
- Both terminal tiles are fixed.
- Every tile has valid ports.
- Every orientation is valid.
- The initial board is unsolved.
- At least one valid solution exists.
- The reference solution reaches the destination.
- The puzzle's difficulty target is reasonable.

Do not reject legitimate alternative solutions.

## 18. Reusable game session architecture

Circuit is the first of multiple interactive games.

Design shared infrastructure that future stages can reuse without forcing every game to use identical gameplay mechanics.

Create or extend a shared game session abstraction supporting:

- Session ID.
- Stage ID.
- Game type.
- Start time.
- Active elapsed time.
- Pause and resume.
- Restart.
- Completion.
- Abandonment.
- Result calculation.
- Progress submission.
- Guest persistence.
- Error handling.

Use a clear game lifecycle, such as:

- Initialising.
- Tutorial.
- Playing.
- Completing.
- Completed.
- Abandoned.

Prevent invalid lifecycle transitions.

Completion must be triggered only once per game session.

Do not allow multiple completion callbacks to award duplicate XP or trigger multiple navigation actions.

Use monotonic timing for elapsed gameplay where supported.

Pause active gameplay timing when the app is backgrounded or the game is explicitly paused.

Do not count background time as active puzzle-solving time.

## 19. Star rating and scoring

Integrate with the existing XP and star-rating infrastructure.

Circuit scoring should primarily reward:

- Successful puzzle completion.
- Move efficiency.
- Optional active completion time as a secondary metric.

Avoid making speed the dominant scoring factor.

The player should not be punished heavily for thoughtful problem-solving.

Use the actual validated puzzle solution cost when defining move-efficiency thresholds.

A possible scoring model is:

- Three stars: efficient completion close to the optimal solution.
- Two stars: successful completion with moderate additional rotations.
- One star: successful completion with substantial additional rotations.

Every legitimate completion should receive at least one star.

The exact thresholds must be configurable and documented.

Inspect the existing backend scoring rules before introducing new ones.

If existing rules are unsuitable for circuit gameplay, introduce a clean game-specific scoring policy while preserving the shared result contract.

Do not hardcode arbitrary XP rewards inside the UI.

Do not let the animation component calculate the authoritative reward.

Use the actual awarded XP and star count supplied by the scoring layer.

## 20. Completion choreography

When the puzzle is successfully solved, execute a coordinated completion sequence.

Suggested timeline relative to puzzle completion:

### 0–400 ms

- Final tile settles into place.
- Electricity travels through the completed connection.
- The final energy pulse reaches the bulb.

### 400–1000 ms

- The bulb switches on.
- Warm golden light expands.
- Electrical activation sound plays.
- Success haptic triggers.
- Completed board remains visible.

### 1000–1400 ms

- Transition into the reusable stage completion experience.
- Confetti begins falling from the top of the phone screen.

### 1400–1800 ms

- Completion heading enters.
- Three large empty star outlines appear.

### 1800 ms onwards

- Earned stars fill sequentially.
- Each filled star receives its own satisfying sound and animation.
- Earned XP and performance metrics appear.
- Navigation actions become available.

Treat the timing as a choreography guideline.

Tune the sequence after inspecting the actual rendered experience.

The sequence should feel rewarding without forcing the user to wait unnecessarily.

Allow reduced-motion users to receive the correct final result immediately.

## 21. Reusable stage completion component

Create a shared completion experience that can be used by Circuit and every future stage.

Suggested name:

`StageCompletionCelebration`

This component must be game-agnostic.

It must not import Circuit-specific engine logic.

Accept a typed result contract containing the necessary presentation information, such as:

- Stage ID.
- Stage display name.
- Game type.
- Earned stars.
- Maximum stars.
- Earned XP.
- Completion status.
- Optional performance metrics.
- Whether a personal best was achieved.
- Next-stage availability.
- Navigation callbacks.

Use the existing application contracts where appropriate rather than introducing duplicate result models.

The component should support one, two or three earned stars.

Do not create separate celebration implementations for each game.

## 22. Confetti animation

Every successful stage completion should trigger confetti falling from the top of the phone.

The confetti should feel celebratory, elegant and consistent with rewire.

Use brand-coloured particles:

- Cobalt blue.
- Mustard yellow.
- Noodle pink.
- Vermilion.
- Optional cream accents.

Use simple geometric particle shapes:

- Small rectangles.
- Circles.
- Triangles.
- Thin ribbons.
- Small geometric fragments.

Avoid generic multicoloured rainbow confetti.

The confetti should originate across the upper edge of the screen and fall naturally downwards.

Introduce variation in:

- Particle size.
- Falling speed.
- Rotation.
- Horizontal drift.
- Initial position.
- Opacity.

The effect should resemble a short celebratory shower rather than a permanent particle emitter.

Render confetti above the completion background without obstructing important text or controls.

Confetti layers must not intercept touch events.

Use a bounded particle count.

Reuse shared animation infrastructure.

Clean up animation resources when the component unmounts.

Do not use an independent JavaScript interval for every particle.

Respect reduced-motion settings.

## 23. Large animated star rewards

The star animation must be one of the signature interactions of rewire.

Initially display three large hollow star outlines.

The stars should be custom SVG illustrations rather than emoji.

Use:

- Rounded geometric star shapes.
- Clean ink or mustard outlines.
- Near-white or transparent interiors.
- A subtle physical depth treatment.

The stars should be prominent and occupy a meaningful portion of the completion screen.

### Star filling animation

Do not simply replace an empty star icon with a filled icon.

The user should visibly see colour being pushed into each earned star outline.

Implement a liquid-like or rising colour-fill animation clipped inside the star shape.

Suggested sequence for each earned star:

1. Empty star outline performs a small anticipatory scale movement.
2. Mustard-yellow colour enters from the bottom of the star.
3. The colour rises inside the star silhouette.
4. The fill reaches the top points.
5. The star expands slightly.
6. A spring animation settles it into position.
7. Small geometric sparkles briefly appear.
8. A satisfying star reward sound plays.
9. A light success haptic triggers.

Use SVG clipping or masking with animated fill geometry.

The colour must remain inside the star outline throughout the animation.

For three earned stars, fill the stars sequentially from left to right.

Use approximately 250–400 milliseconds of stagger between star animations as an initial tuning target.

Consider slightly increasing the sound pitch or using three complementary reward tones if supported cleanly by the existing audio system.

Unearned stars must remain hollow.

Never animate an unearned star as if it was awarded.

The final star count must exactly match the actual game result.

The star component should be independently reusable on other result screens or journey-map celebrations.

## 24. Completion screen design

Use the established near-white background.

The screen should feel like a premium celebratory editorial poster.

Suggested composition:

- Falling confetti.
- Small uppercase stage-completion label.
- Large animated stars.
- Bold completion heading.
- Earned XP.
- Compact performance metrics.
- Optional Noodle celebration pose.
- Two clear navigation actions.

Suggested copy:

"STAGE 01 COMPLETE"

"You made the connection."

"+[actual XP] XP"

For Circuit, display meaningful metrics such as:

- Moves.
- Completion time.
- Star rating.

Do not invent statistics or cognitive improvement percentages.

Use the existing Noodle celebrate asset if available.

The mascot should complement the star animation rather than compete with it.

Keep the screen visually uncluttered.

## 25. Completion navigation

The result screen must contain two clear actions.

### Primary action

"Continue →"

This should continue the user's progression towards the next stage.

### Secondary action

"Return to map"

This should navigate back to the journey map.

Use the existing navigation infrastructure.

The primary action should use the existing cobalt button treatment.

The secondary action should be an outlined or quieter secondary button.

Both controls must have accessible touch targets.

### Guest progression

The existing Stage 1 guest experience must remain functional.

If the user must authenticate before accessing Stage 2:

- Persist their completed Stage 1 result locally.
- Preserve their earned stars and XP.
- Route the Continue action through the existing save-progress or authentication flow.
- Resume the intended Stage 2 journey after successful authentication.
- Avoid requiring the user to replay Stage 1.
- Avoid losing progress if authentication is cancelled or fails.

Return to map must remain available.

Do not introduce an authentication requirement before the first game unless one already exists and is explicitly required by the product.

### Authenticated progression

For authenticated users:

- Continue should open the next available stage through the existing progression logic.
- Return to map should display the completed stage and updated progression.

Respect premium restrictions.

Do not bypass the existing paywall.

Do not hardcode navigation directly to an inaccessible stage.

## 26. Journey map integration

Update Stage 1 presentation to reflect the new game.

Suggested display name:

"circuit."

Suggested short description:

"Make the connection."

Use a custom circuit or lightning icon consistent with the game artwork.

Preserve existing stable stage IDs where possible.

Do not break existing database relationships or user progression records.

When the user returns to the map:

- Stage 1 should display its actual completion status.
- Earned stars should appear correctly.
- XP should reflect the completed result.
- The completed road segment should update.
- The next stage should unlock according to existing rules.
- Noodle should react using existing journey-map celebration behaviour.

Avoid awarding rewards again when the map is opened.

Coordinate the game completion celebration with the map progression animation so that they feel complementary rather than repetitive.

## 27. Audio architecture

Inspect the existing audio controller before implementing additional audio infrastructure.

Reuse existing assets where appropriate, including:

- `button_tap.mp3`
- `exercise_complete.mp3`
- `natural_ignite.mp3`

Potential additional sound assets:

- `tile_rotate.mp3`
- `circuit_connect.mp3`
- `circuit_disconnect.mp3`
- `bulb_activate.mp3`
- `star_fill.mp3`
- `star_reward.mp3`
- `celebration.mp3`

These are proposed filenames, not confirmed existing assets.

Do not introduce broken asset imports.

If a required sound is missing:

- Reuse a suitable existing sound temporarily.
- Document the missing asset.
- Expose a clear semantic sound-event mapping.
- Ensure replacing the sound later does not require gameplay changes.

Use semantic events such as:

- Tile rotated.
- Connection created.
- Connection broken.
- Circuit completed.
- Star filling.
- Star awarded.
- Stage completed.

Do not couple gameplay components directly to individual audio filenames.

Preload short gameplay sounds.

Handle overlapping sounds responsibly.

Respect global mute preferences.

Release audio resources when appropriate.

Avoid unnecessary background music.

Ensure the game remains fully playable without audio.

## 28. Haptic architecture

Create or extend a shared semantic haptic utility.

Support feedback categories such as:

- Selection.
- Light impact.
- Medium impact.
- Success.
- Error.
- Reward.

Use haptics intentionally.

Recommended mapping:

- Tile rotation: selection tick.
- Newly established connection: light impact.
- Fixed tile interaction: optional restrained feedback.
- Final bulb activation: success feedback.
- Individual earned star: light reward tick.
- Completion: celebratory success feedback.

Avoid vibrating continuously while electricity is flowing.

Do not block gameplay while awaiting haptic promises.

Handle unsupported platforms gracefully.

## 29. React Native architecture

Follow the existing repository conventions.

A possible structure is:

```text
apps/mobile/src/
  games/
    core/
      types.ts
      gameSession.ts
      scoring.ts
      useGameSession.ts

    shared/
      components/
        GameShell.tsx
        GameHeader.tsx
        GameHUD.tsx
        GameInstruction.tsx
        StageCompletionCelebration.tsx
        AnimatedRewardStar.tsx
        ConfettiShower.tsx
        GameResultMetrics.tsx
        GameResultActions.tsx

      feedback/
        gameAudio.ts
        gameHaptics.ts

    circuit/
      engine/
        types.ts
        directions.ts
        rotateTile.ts
        connectivity.ts
        validatePuzzle.ts
        scoring.ts

      puzzles/
        stageOnePuzzle.ts

      components/
        CircuitBoard.tsx
        CircuitTile.tsx
        CircuitWire.tsx
        ElectricalFlow.tsx
        PowerSource.tsx
        DestinationBulb.tsx
        CircuitTutorial.tsx

      hooks/
        useCircuitGame.ts

      CircuitGameScreen.tsx
```

This is a suggested architecture.

Adapt it to the actual repository rather than introducing parallel directories that duplicate existing functionality.

Keep route files thin.

Keep game-specific logic within the Circuit feature.

Keep shared presentation components game-agnostic.

Keep backend communication in the existing API service layer.

Avoid placing the entire game inside one large screen component.

## 30. React Native engineering practices

Use strict TypeScript.

Avoid unnecessary `any` types.

Use discriminated unions where appropriate.

Separate:

- Domain logic.
- Session state.
- Rendering.
- Animation state.
- Side effects.
- Persistence.
- Navigation.
- API communication.

Keep state local when it is only relevant to the current game.

Use the existing global state manager for cross-screen progression and user preferences.

Do not store frame-by-frame animation state in Zustand or ordinary React state.

Use Reanimated shared values for visual animation state.

Memoise tile components where profiling or component behaviour justifies it.

Avoid premature optimisation and unnecessary abstractions.

Ensure changing one tile does not unnecessarily recreate the entire board.

Cache static SVG geometry.

Keep React keys stable.

Avoid inline side effects during rendering.

Clean up subscriptions, timers and animation callbacks.

Handle component unmounting during gameplay and celebration.

Prevent stale closures and duplicate asynchronous submissions.

Use theme tokens rather than repeating hardcoded colour values throughout components.

Avoid adding a game engine, Skia, Unity, Godot, Lottie or Rive for this feature.

Use the existing React Native, SVG, Reanimated and Expo infrastructure.

## 31. FastAPI integration

Inspect the existing backend exercise, attempt, result and progression architecture.

Do not create an independent game backend if the existing architecture can be extended cleanly.

Preserve stable stage identifiers and existing user progress.

The backend should support a game-specific result payload through a consistent shared exercise-result contract.

For Circuit, relevant submission data may include:

- Session or attempt ID.
- Stage ID.
- Game type.
- Puzzle ID.
- Puzzle version.
- Accepted rotation sequence or final board state.
- Reported active elapsed time.
- Completion status.

Do not blindly trust client-submitted XP, stars or completion flags.

The backend should calculate or validate authoritative rewards.

For Circuit, the backend can reconstruct the board from the known initial puzzle definition and the accepted rotation sequence.

Validate that:

- The puzzle exists.
- The puzzle version is supported.
- The stage is accessible to the user.
- Every rotation targets a valid rotatable tile.
- Fixed terminals were not modified.
- The final circuit is genuinely solved.
- The accepted move count is consistent with the submitted sequence.
- Timing values are within reasonable bounds.
- The attempt belongs to the authenticated user when applicable.

Treat client-reported elapsed time as a gameplay metric rather than a tamper-proof measurement.

Do not claim that offline client timing is fully trustworthy.

Keep the validation proportional to the assignment's scope.

Do not implement unnecessary anti-cheat infrastructure.

## 32. Backend code quality

Follow existing FastAPI and SQLAlchemy conventions.

Maintain separation between:

- API routers.
- Pydantic request and response schemas.
- Domain validation.
- Game-specific scoring services.
- Progression services.
- Database models and persistence.

Keep route handlers thin.

Use the existing asynchronous database session infrastructure.

Avoid blocking database operations inside asynchronous handlers.

Use explicit database transactions for operations that update:

- Attempt completion.
- XP rewards.
- Earned stars.
- Stage progression.

Ensure these related updates are atomic.

Use appropriate database constraints to prevent duplicate reward events.

Use the existing migration infrastructure if schema changes are genuinely required.

Do not perform destructive database migrations.

Do not unnecessarily change unrelated endpoints.

Use structured error responses.

Do not expose sensitive internal exception details.

Update API documentation where relevant.

## 33. Idempotency and duplicate reward prevention

This is essential.

A successful game session must not award XP multiple times because of:

- Rapid taps.
- Duplicate completion callbacks.
- Network retries.
- App backgrounding.
- Component remounting.
- Guest synchronisation.
- Repeated navigation.
- Reopening the result screen.

Use a stable attempt or session identifier.

Reuse the existing idempotency mechanism if available.

Otherwise, implement a suitable unique database constraint and transactional completion logic.

Repeated submissions of the same completed attempt should return the existing authoritative result without awarding additional XP.

If the same identifier is reused with conflicting result data, handle the conflict explicitly.

Do not rely solely on a client-side boolean to prevent duplicate backend rewards.

## 34. Guest and offline persistence

The first game should remain playable without requiring a network round trip for every move.

All core gameplay and electrical connectivity calculations must happen locally.

For guest users:

- Store the puzzle attempt locally.
- Persist the completed result.
- Preserve the attempt identifier.
- Preserve the information required for later backend validation.
- Synchronise the result after successful authentication.
- Prevent duplicate reward synchronisation.

Use the existing local persistence infrastructure.

Do not store large gameplay payloads in SecureStore if a more appropriate existing persistence mechanism is available.

Keep sensitive authentication data separate from ordinary gameplay state.

If the network is unavailable after completion:

- Preserve the result.
- Display an appropriate saved-locally or pending-sync state.
- Avoid blocking the celebratory experience.
- Retry synchronisation through the existing mechanism.

Do not silently discard completed attempts.

Clearly distinguish locally calculated provisional rewards from backend-confirmed rewards where necessary.

## 35. Performance requirements

Target smooth gameplay and responsive touch interactions on typical Android and iOS devices.

Test using the actual Expo environment and supported dependency versions.

Ensure:

- Tile rotations remain responsive.
- Electrical animations do not cause visible frame drops.
- The board does not rerender unnecessarily.
- Confetti uses bounded resources.
- Star animations remain smooth.
- Audio playback does not delay interactions.
- No unnecessary network requests occur during tile rotation.
- No uncontrolled timers remain after leaving the game.
- No animation resources leak across navigation.

Use profiling where practical.

Do not claim a guaranteed frame rate without measuring it.

## 36. Accessibility

Support:

- Reduced-motion preferences.
- Global mute preferences.
- Readable text contrast.
- Accessible touch targets.
- Screen-reader labels.
- Clear non-colour indicators of active connectivity.
- Accessible completion announcements.

Provide meaningful tile accessibility labels where practical, including:

- Tile position.
- Tile type.
- Current orientation.
- Whether the tile is powered.
- Whether it is fixed or rotatable.

The game should not rely entirely on colour, sound or haptics to communicate success.

Avoid rapidly flashing electrical effects.

Reduced-motion mode should preserve all gameplay functionality while simplifying electrical, confetti and star animations.

## 37. Testing

### Circuit engine unit tests

Test:

- All tile rotations.
- Orientation wrapping.
- Reciprocal port matching.
- Invalid connections.
- Boundary handling.
- Fixed tiles.
- Branching pathways.
- Cyclic networks.
- Source connectivity.
- Disconnected networks.
- Successful destination connectivity.
- Alternative valid solutions.
- Initial puzzle validation.
- Move counting.
- Scoring thresholds.

### Game session tests

Test:

- Session initialisation.
- Restart.
- Pause and resume.
- Backgrounding.
- Completion.
- Duplicate completion prevention.
- Abandonment.
- Result persistence.

### Backend tests

Test:

- Valid completed attempts.
- Invalid puzzle identifiers.
- Invalid puzzle versions.
- Invalid tile rotations.
- Attempts to rotate fixed tiles.
- Unsolved submissions.
- Incorrect client-reported rewards.
- Duplicate submissions.
- Transactional reward updates.
- Guest result synchronisation.
- Stage access restrictions.

### UI and interaction tests

Test:

- Rapid tile tapping.
- Magnetic rotation behaviour.
- Electrical activation.
- Electrical disconnection.
- Bulb illumination.
- One-star completion.
- Two-star completion.
- Three-star completion.
- Confetti rendering.
- Star-fill animation.
- Sound enabled and disabled.
- Reduced-motion mode.
- Continue navigation.
- Return-to-map navigation.
- Authentication interruption.
- Network interruption.

Test the actual user journey on a physical mobile device where possible.

Verify Expo Web behaviour and provide graceful fallbacks where native features are unavailable.

## 38. Implementation phases

### Phase 1 — Audit and planning

Inspect the repository.

Document the implementation plan and existing contracts.

Identify reusable infrastructure.

### Phase 2 — Circuit domain engine

Implement the pure TypeScript engine.

Define and validate the Stage 1 puzzle.

Implement connectivity traversal and scoring.

Write engine unit tests.

### Phase 3 — Gameplay UI

Implement the responsive game screen.

Build the tactile tile components.

Create source and destination artwork.

Implement magnetic rotations.

### Phase 4 — Electrical visual effects

Implement active wire rendering.

Add travelling electrical pulses.

Implement propagation and disconnection animations.

Implement bulb activation.

### Phase 5 — Shared feedback and celebration

Integrate audio and haptics.

Create reusable confetti.

Create reusable animated reward stars.

Create the shared stage completion experience.

### Phase 6 — Backend and progression integration

Integrate attempt submission.

Validate circuit results.

Implement authoritative rewards.

Preserve guest persistence.

Prevent duplicate rewards.

Integrate map progression and navigation.

### Phase 7 — Testing and polish

Test complete user flows.

Inspect rendered screens.

Tune animations, sound timing and visual hierarchy.

Fix interaction and performance issues.

Update documentation.

## 39. Acceptance criteria

Do not consider Stage 1 complete until:

- Stage 1 opens the new Circuit game.
- Exactly one medium-difficulty puzzle is presented.
- The puzzle is guaranteed to be solvable.
- The power source occupies a fixed starting tile.
- The destination bulb occupies a fixed destination tile.
- Rotatable tiles feel tactile and magnetic.
- Every accepted rotation produces appropriate feedback.
- Electrical connectivity is logically correct.
- Yellow electrical energy visibly travels through connected wires.
- Curved electrical paths are animated correctly.
- Disconnected pathways lose power.
- The bulb remains off until a valid connection reaches it.
- The bulb illuminates beautifully when the circuit is solved.
- The player has time to appreciate the completed circuit.
- Confetti falls from the top of the screen.
- Three large hollow stars initially appear.
- Earned stars fill with animated mustard-yellow colour.
- Star sounds and haptics are synchronised with the animation.
- Unearned stars remain hollow.
- The completion experience is reusable by future games.
- Earned XP and stars reflect the actual result.
- Continue and Return to map both work.
- Guest progress is preserved.
- Authentication requirements are respected.
- Existing premium restrictions remain intact.
- Duplicate XP awards are prevented.
- The backend validates completed puzzle results.
- Existing functionality is not broken.
- The game is responsive across supported screen sizes.
- The actual mobile experience has been visually inspected.

## 40. Final deliverables

After implementation, provide:

- A summary of the completed functionality.
- Files created and modified.
- Architectural decisions.
- Puzzle definition and difficulty rationale.
- Scoring and reward rules.
- Backend integration details.
- Reusable components available for future games.
- Audio assets used.
- Missing audio assets, if any.
- Tests executed and their results.
- Known limitations.
- Remaining recommendations.

Update:

`docs/implementation-plans/CIRCUIT_IMPLEMENTATION_PLAN.md`

Also update relevant blueprint, gameplay and API documentation.

Capture actual screenshots of:

1. Initial Circuit board.
2. Partially energised circuit.
3. Fully completed circuit with illuminated bulb.
4. Stage completion screen with earned stars.

Inspect the screenshots and refine the visual implementation before declaring completion.

Do not consider the task finished simply because the code compiles.

The final experience should make the user feel that they have personally brought something to life through their own thinking.

Make this the first memorable gameplay moment of rewire.

All required Circuit gameplay and celebration audio assets have now been generated and are available in `apps/mobile/assets/sounds/`.

Use the following exact filenames:

- `tile_rotate.mp3`
- `circuit_connect.mp3`
- `bulb_activate.mp3`
- `confetti_burst.mp3`
- `star_fill.mp3`
- `star_reward.mp3`

Reuse existing `exercise_complete.mp3`, `button_tap.mp3` and `natural_ignite.mp3` where appropriate.

Inspect actual audio durations before finalising animation choreography. Preload the sounds, use semantic audio events, respect global mute preferences and prevent excessive overlapping playback.

No additional external visual assets are required. Render all circuit tiles, wires, power sources, light bulbs, electrical pulses, reward stars, confetti and sparkles programmatically using React Native SVG and Reanimated.

Reuse existing Noodle mascot assets and theme tokens. Do not introduce unnecessary dependencies, external image-generation requirements or placeholder artwork.

Prioritise a visually exceptional, responsive and fully functional single-round Circuit experience with reusable game infrastructure and completion animations.