import { NoodlePose, PoseNormalization, SoundCueKey } from './types';

/**
 * Definitive 11.0-second Awakening timeline milestones (in milliseconds).
 * Calibrated against measured binary durations and leading silence of bundled MP3s.
 */
export const TIMELINE_MS = {
  // Scene A — The Silence (0.0s - 1.5s)
  WORDMARK_HOLD_END: 800,
  WORDMARK_END: 1500,

  // Scene B — The Wandering Mind (1.5s - 4.5s)
  THOUGHT_START: 1500,
  THOUGHT_SWIPE_START: 4000,
  THOUGHT_END: 4500,

  // Scene C — Meet Noodle (4.5s - 8.0s)
  NOODLE_ENTER: 4500,
  NOODLE_DIALOGUE_1: 5000,
  NOODLE_IDLE_GESTURE: 5200,
  NOODLE_DIALOGUE_2: 5350,
  NOODLE_CROUCH_START: 6800,
  NOODLE_JUMP_LAUNCH: 6960,
  NOODLE_FALL_START: 7400,
  NOODLE_FALL_FADE: 7850,
  NOODLE_EXIT_END: 8000,

  // Scene D — Neural Ignition (8.0s - 11.0s+)
  // Trigger natural_ignite.mp3 180ms early to compensate for its 192ms leading silence
  NEURAL_AUDIO_START: 7820,
  NEURAL_IGNITE_START: 8000,
  NEURAL_WAVE_END: 9750,
  CTA_ENTER: 9800,
  SEQUENCE_COMPLETE: 11000,
} as const;

/**
 * Reduced-motion compressed timeline (calm cross-fades, prompt CTA).
 */
export const REDUCED_TIMELINE_MS = {
  WORDMARK_FADE_START: 700,
  THOUGHT_START: 1050,
  NOODLE_START: 3200,
  NEURAL_START: 5400,
  CTA_ENTER: 6000,
  SEQUENCE_COMPLETE: 6800,
} as const;

/**
 * Calibrated playback gains (adjusted from ffprobe loudness analysis):
 * - wordmark_sweep: quiet -17.4 dB peak -> 0.75
 * - noodle_fall: hot -13.4 dB mean -> 0.24 so it never masks natural_ignite
 * - natural_ignite: quiet -12.0 dB peak -> 0.90
 */
export const SOUND_VOLUMES: Record<SoundCueKey, number> = {
  wordmark_sweep: 0.75,
  scene_swoosh: 0.45,
  noodle_pop: 0.55,
  noodle_idle: 0.2,
  noodle_jump: 0.5,
  noodle_fall: 0.24,
  natural_ignite: 0.9,
  cta_arrive: 0.35,
  button_tap: 0.3,
  exercise_complete: 0.65,
};

/**
 * Measured RGBA bounding-box & foot-baseline anchor corrections across the 4 poses.
 * Keeps Noodle's brain mass & ground contact line steady during idle -> crouch -> jump swaps.
 */
export const POSE_NORMALIZATION: Record<NoodlePose, PoseNormalization> = {
  idle: { scale: 1.0, offsetX: 0, offsetY: 0 },
  crouch: { scale: 1.02, offsetX: -0.021, offsetY: 0.049 },
  jump: { scale: 1.13, offsetX: -0.025, offsetY: 0.035 },
  celebrate: { scale: 1.03, offsetX: 0.001, offsetY: -0.004 },
};

export const NOODLE_SPRITES: Record<NoodlePose, number> = {
  idle: require('../../../assets/images/noodle-idle.png'),
  crouch: require('../../../assets/images/noodle-crouch.png'),
  jump: require('../../../assets/images/noodle-jump.png'),
  celebrate: require('../../../assets/images/noodle-celebrate.png'),
};

export const SOUND_SOURCES: Record<SoundCueKey, number> = {
  wordmark_sweep: require('../../../assets/sounds/wordmark_sweep.mp3'),
  scene_swoosh: require('../../../assets/sounds/scene_swoosh.mp3'),
  noodle_pop: require('../../../assets/sounds/noodle_pop.mp3'),
  noodle_idle: require('../../../assets/sounds/noodle_idle.mp3'),
  noodle_jump: require('../../../assets/sounds/noodle_jump.mp3'),
  noodle_fall: require('../../../assets/sounds/noodle_fall.mp3'),
  natural_ignite: require('../../../assets/sounds/natural_ignite.mp3'),
  cta_arrive: require('../../../assets/sounds/cta_arrive.mp3'),
  button_tap: require('../../../assets/sounds/button_tap.mp3'),
  exercise_complete: require('../../../assets/sounds/exercise_complete.mp3'),
};
