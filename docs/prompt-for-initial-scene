# rewire. — The Awakening: Cinematic First-Launch Experience

Act as a senior React Native engineer, creative developer, motion designer and mobile game UX specialist.

Implement a production-quality, cinematic first-launch experience for rewire., a cognitive fitness mobile application designed for the AI generation.

This must feel like the opening sequence of a premium indie mobile game, not a traditional onboarding carousel or corporate splash screen.

## 1. Repository and implementation context

Before implementing anything, inspect:

- `docs/BLUEPRINT.md`
- `docs/BRAND_DESIGN_SYSTEM.md`
- `apps/mobile/app/`
- Existing authentication and onboarding navigation
- Existing design tokens and reusable UI primitives
- `apps/mobile/package.json`
- `apps/mobile/assets/images/noodle.jpg`

Preserve the existing backend, authentication, Stripe checkout, database schema and stage progression functionality.

Use the existing React Native, Expo Router, TypeScript, React Native Reanimated and React Native SVG infrastructure.

Do not implement the intro as an MP4, GIF, WebView or prerecorded full-screen video. All screen transitions and neural network animations must be rendered natively.

## 2. Art direction

Follow the existing Contemporary Bauhaus Editorial design system, combined with playful vintage rubber-hose cartoon motion.

Use the following colours:

- Background: #F5F0E6
- Ink: #171717
- Cobalt: #243BC5
- Mustard: #E5B94B
- Vermilion: #D94A38
- Dormant neural connections: #D8D3C8
- Active neural connections: pink sampled from the existing Noodle mascot

Preserve the exact existing lowercase rewire. wordmark, bold typography, tight tracking and mandatory full stop.

Avoid gradients, glassmorphism, heavy shadows, generic AI imagery, excessive neon effects and stock illustrations.

The overall experience should feel handcrafted, intelligent, playful, kinetic and premium.

## 3. Animation timeline

Create a single continuous animation sequence lasting approximately 9–11 seconds.

All transitions must happen automatically without requiring swipes, taps or Next buttons. The final Start thinking CTA is the first required interaction.

### Scene A — The Silence (0–1.5 seconds)

Display a full-screen warm cream background.

Place the existing rewire. wordmark exactly in the centre of the screen.

The wordmark should initially appear still and confident.

After a short hold, progressively erase the wordmark from right to left using an animated clipping mask or background-coloured overlay.

Synchronise the disappearance with a soft reverse electronic sweep.

Do not simply fade the entire wordmark uniformly.

### Scene B — The Wandering Mind (1.5–4.5 seconds)

Reveal the following text in staggered lines:

"When was the last time you solved something without AI?"

Use bold editorial typography, centred composition and generous negative space.

Emphasise "without AI?" in cobalt blue.

Behind the text, create a full-screen field of approximately 25–35 small hand-drawn intellectual doodles using lightweight SVG paths.

Include:

- Chemistry flasks
- Pi symbols
- Mathematical equations
- Atoms
- Lightbulbs
- Question marks
- Geometric shapes
- Spirals
- Stars
- Pencils
- Small neuron illustrations

Distribute the doodles organically across the screen rather than in a rigid grid.

Animate each doodle with subtle independent floating, rotation and vertical oscillation.

Use low-opacity ink, cobalt, mustard and vermilion. Maintain excellent text readability.

The background should feel alive, like thoughts drifting through a mind.

After the question has been readable for sufficient time, automatically translate the entire scene offscreen to the left.

Synchronise the transition with a short, premium swoosh sound.

### Scene C — Meet Noodle (4.5–7.5 seconds)

Introduce the existing Noodle mascot.

Noodle is a pink retro cartoon brain with thick black outlines, vintage cartoon eyes, cream gloves and cobalt sneakers.

Do not redesign or replace the mascot.

Animate Noodle entering the centre of the screen with a spring-based bounce, slight overshoot and squash-and-stretch.

Display the dialogue:

"Hey, thinker."

Followed by:

"Let's give your brain a comeback."

Use staggered text animation.

Noodle should exhibit subtle idle motion while the dialogue is visible.

If a rigged character asset is available, add blinking, arm movement and a small anticipatory crouch.

Otherwise, animate the existing raster asset as a complete character using translation, rotation, scaling and squash-and-stretch. Do not fake independent limb movement on a flat image.

After the dialogue, Noodle performs a playful jump.

Animation sequence:

1. Compress slightly in anticipation.
2. Spring upwards.
3. Rotate slightly during the jump.
4. Accelerate downwards.
5. Exit completely below the bottom edge of the screen.

Synchronise the movement with a soft cartoon spring sound and descending swoosh.

The movement must feel physically coherent and expressive.

### Scene D — Neural Ignition (7.5–10 seconds)

As Noodle disappears, reveal an organic neural network covering the entire screen.

The network initially consists of muted grey nodes and thin grey connections.

Construct the network programmatically using React Native SVG.

Use approximately 20–30 nodes and curved connections, arranged organically across the available screen dimensions.

Avoid making it look like a corporate technology diagram or a rigid grid.

Begin activation at a central neuron.

Animate a small pink electrical pulse travelling along each connected pathway.

As the pulse reaches another neuron:

- Change the neuron from grey to Noodle pink.
- Briefly expand its radius.
- Illuminate its connected pathways.
- Propagate activation to neighbouring neurons.

Use a breadth-first or distance-based propagation schedule so that activation spreads naturally through the network.

Use animated stroke dash offsets, path interpolation or lightweight travelling particles.

The final effect should feel like a dormant brain waking up.

While the neural activation is taking place, animate the primary CTA entering from below the screen.

Display the heading:

"Your mind. Your move."

Primary button:

"Start thinking →"

Supporting microcopy:

"No AI. Just you."

The CTA must be cobalt blue with cream or white typography and follow the existing button design system.

Use a spring transition with a subtle overshoot.

Synchronise the final arrival with a warm electronic activation chime and light haptic feedback.

After the main animation completes, keep the neural network gently alive with occasional low-intensity pulses.

The CTA must remain fully interactive.

## 4. Audio direction

Use Expo Audio or the audio library already compatible with the installed Expo SDK.

Use short, locally bundled sound effects:

- Wordmark disappearance: soft reverse sweep
- Scene transition: airy swoosh
- Noodle entrance: subtle spring or pop
- Noodle exit: descending swoosh
- Neural activation: warm ascending electronic chime
- CTA press: soft tactile click

Avoid loud, intrusive or childish sounds.

Do not use narration or continuous background music.

Provide a discreet mute control. Respect the user's audio preferences and handle platform autoplay restrictions gracefully.

Audio must never block or delay the animation sequence.

If final audio assets are unavailable, create clearly documented integration points and keep the sequence fully functional without sound.

## 5. First-launch persistence and routing

The cinematic intro must only play on the first launch of the app on a device or browser.

Use a persistent, versioned local storage flag such as:

`rewire:intro_completed:v1`

Use AsyncStorage or an existing compatible persistence abstraction.

Do not depend on authentication to determine whether the intro should play.

Set the completion flag when the user taps Start thinking or explicitly skips the cinematic intro.

If the app is closed before completion, allow the intro to replay on the next launch.

Returning users must bypass the cinematic sequence and follow the appropriate existing authentication or main-app route.

After Start thinking is tapped, navigate directly to the first playable cognitive exercise without requiring login or a diagnostic questionnaire.

Preserve the anonymous exercise result locally and associate it with the user's account after authentication, without double-counting XP or stage completion.

Provide a developer-only mechanism to reset the intro flag for testing and the assignment walkthrough.

## 6. Technical architecture

Create modular, reusable components, following the existing project conventions.

Suggested structure:

- `src/features/awakening/AwakeningSequence.tsx`
- `src/features/awakening/scenes/WordmarkScene.tsx`
- `src/features/awakening/scenes/ThoughtScene.tsx`
- `src/features/awakening/scenes/NoodleScene.tsx`
- `src/features/awakening/scenes/NeuralScene.tsx`
- `src/features/awakening/components/FloatingDoodles.tsx`
- `src/features/awakening/components/NeuralNetwork.tsx`
- `src/features/awakening/components/AnimatedNoodle.tsx`
- `src/features/awakening/hooks/useAwakeningTimeline.ts`
- `src/features/awakening/hooks/useIntroAudio.ts`
- `src/features/awakening/constants.ts`

Use a single coordinated timeline or explicit state machine rather than unrelated timers distributed across components.

Use Reanimated shared values, animated styles, withTiming, withSpring, withSequence and withDelay where appropriate.

Keep animation work off the JavaScript thread wherever practical.

Preload required assets before starting the sequence.

Clean up all animations, audio resources and subscriptions when the sequence unmounts.

Avoid unnecessary rerenders, unstable random positions and layout recalculations.

## 7. Accessibility and responsiveness

Support iOS, Android and Expo Web.

Respect safe-area insets and different screen dimensions.

Maintain legible text and prevent clipping on smaller devices.

Include a discreet Skip control.

Respect reduced-motion preferences. When reduced motion is enabled, replace large movements and bouncing with short fades and present the CTA promptly.

Do not use rapid flashing or strobing effects.

Ensure the sequence remains functional when audio is unavailable.

## 8. Quality bar

The experience must feel deliberately choreographed rather than like a collection of unrelated animation effects.

Pay particular attention to:

- Anticipation
- Squash-and-stretch
- Follow-through
- Easing curves
- Staggered typography
- Audio synchronisation
- Seamless scene transitions
- Visual hierarchy
- Character personality
- Smooth performance

Target 60 FPS on typical mobile devices.

Do not overengineer the implementation or introduce unnecessary dependencies.

## 9. Deliverables and acceptance criteria

Implement the actual working experience in the repository, not just a design mockup.

Verify:

- The sequence starts automatically on first launch.
- The wordmark disappears progressively from right to left.
- Background doodles move independently.
- The question screen automatically swipes left.
- Noodle enters, delivers the challenge, jumps and exits downwards.
- The neural network transitions from grey to pink through visible signal propagation.
- The CTA animates into view and remains interactive.
- Start thinking opens the first playable exercise.
- Returning users do not see the intro again.
- Reduced-motion and muted experiences work.
- Expo Web remains functional.
- Existing authentication, progress tracking and payment flows are not broken.

Before making changes, briefly outline the implementation plan and identify any dependency compatibility concerns.

After implementation, report modified files, new dependencies, testing instructions, any placeholder assets and any remaining limitations.

The intended emotional outcome is that the user feels their brain has just switched on.

Build the experience accordingly.

All required visual and audio assets have been prepared under apps/mobile/assets/.

Inspect the assets before implementation.

Use the transparent Noodle character poses combined with React Native Reanimated to create expressive character motion.

Do not introduce Rive, Lottie, video playback or a full animation framework for this implementation.

Generate all floating background doodles and the neural network programmatically using React Native SVG.

Use the supplied audio assets and synchronise them with the corresponding animation timeline events.

Ensure all assets are preloaded before the cinematic sequence begins.

Maintain consistent character scale and positioning across Noodle's poses to avoid visible jumps when switching images.

Use squash-and-stretch, anticipation, spring physics, easing and follow-through to make the character feel alive rather than like a static image being moved around.

First implement the complete sequence with correct timing, navigation and persistence. Then perform a dedicated motion and audio polish pass.

Test the experience on mobile and Expo Web before marking it complete.