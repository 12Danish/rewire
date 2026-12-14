import { NoodlePose, PoseNormalization, SoundCueKey } from './types';

/**
 * Definitive 11.0-second Awakening timeline milestones (in milliseconds).
 * Calibrated against measured binary durations and leading silence of bundled MP3s.
 */
export const TIMELINE_MS = {
  // Scene A — The Silence (0.0s - 1.6s)
  WORDMARK_HOLD_END: 900,
  WORDMARK_END: 1600,

  // Scene B — The Wandering Mind (1.6s - 5.9s, +1.3s comfortable reading hold)
  THOUGHT_START: 1600,
  THOUGHT_SWIPE_START: 5400,
  THOUGHT_END: 5900,

  // Scene C — Meet Noodle (5.9s - 10.0s, +1.6s comfortable reading hold)
  NOODLE_ENTER: 5900,
  NOODLE_DIALOGUE_1: 6400,
  NOODLE_IDLE_GESTURE: 6600,
  NOODLE_DIALOGUE_2: 6750,
  NOODLE_CROUCH_START: 8800,
  NOODLE_JUMP_LAUNCH: 8960,
  NOODLE_FALL_START: 9400,
  NOODLE_FALL_FADE: 9850,
  NOODLE_EXIT_END: 10000,

  // Scene D — Neural Ignition (10.0s - 13.0s+)
  // Trigger natural_ignite.mp3 180ms early to compensate for its 192ms leading silence
  NEURAL_AUDIO_START: 9820,
  NEURAL_IGNITE_START: 10000,
  NEURAL_WAVE_END: 11750,
  CTA_ENTER: 11800,
  SEQUENCE_COMPLETE: 13000,
} as const;

/**
 * Reduced-motion compressed timeline (calm cross-fades, prompt CTA).
 */
export const REDUCED_TIMELINE_MS = {
  WORDMARK_FADE_START: 800,
  THOUGHT_START: 1150,
  NOODLE_START: 4500,
  NEURAL_START: 7900,
  CTA_ENTER: 8500,
  SEQUENCE_COMPLETE: 9300,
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
  tile_rotate: 0.42,
  circuit_connect: 0.48,
  bulb_activate: 0.72,
  confetti_burst: 0.55,
  star_fill: 0.45,
  star_reward: 0.62,
  echo_node: 0.6,
  echo_dissolve: 1.0,
  echo_error: 0.46,
  echo_complete: 0.58,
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
  tile_rotate: require('../../../assets/sounds/tile_rotate.mp3'),
  circuit_connect: require('../../../assets/sounds/circuit_connect.mp3'),
  bulb_activate: require('../../../assets/sounds/bulb_activate.mp3'),
  confetti_burst: require('../../../assets/sounds/confetti_burst.mp3'),
  star_fill: require('../../../assets/sounds/star_fill.mp3'),
  star_reward: require('../../../assets/sounds/star_reward.mp3'),
  echo_node: require('../../../assets/sounds/echo_node.mp3'),
  echo_dissolve: require('../../../assets/sounds/echo_dissolve.mp3'),
  echo_error: require('../../../assets/sounds/echo_error.mp3'),
  echo_complete: require('../../../assets/sounds/echo_complete.mp3'),
};
