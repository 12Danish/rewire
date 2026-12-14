export type AwakeningSceneId = 'wordmark' | 'thought' | 'noodle' | 'neural';

export type NoodlePose = 'idle' | 'crouch' | 'jump' | 'celebrate';

export type SoundCueKey =
  | 'wordmark_sweep'
  | 'scene_swoosh'
  | 'noodle_pop'
  | 'noodle_idle'
  | 'noodle_jump'
  | 'noodle_fall'
  | 'natural_ignite'
  | 'cta_arrive'
  | 'button_tap'
  | 'exercise_complete'
  | 'tile_rotate'
  | 'circuit_connect'
  | 'bulb_activate'
  | 'confetti_burst'
  | 'star_fill'
  | 'star_reward'
  | 'echo_node'
  | 'echo_dissolve'
  | 'echo_error'
  | 'echo_complete';

export type TimelineCueId =
  | 'wordmark_sweep'
  | 'scene_swoosh'
  | 'noodle_pop'
  | 'noodle_idle'
  | 'noodle_crouch'
  | 'noodle_jump'
  | 'noodle_fall'
  | 'noodle_fall_fade'
  | 'natural_ignite'
  | 'neural_haptic'
  | 'cta_arrive'
  | 'sequence_complete';

export interface PoseNormalization {
  /** Relative scale factor to keep brain body size consistent across poses */
  scale: number;
  /** Fractional horizontal shift relative to container size */
  offsetX: number;
  /** Fractional vertical shift relative to container size (aligns feet baseline) */
  offsetY: number;
}
