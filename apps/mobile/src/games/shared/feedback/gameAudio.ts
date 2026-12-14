import { SoundCueKey } from '@/features/awakening/types';
import { soundController } from '@/lib/soundController';

export type GameSoundEvent =
  | 'tile_rotated'
  | 'connection_created'
  | 'connection_broken'
  | 'circuit_completed'
  | 'echo_node'
  | 'echo_dissolve'
  | 'echo_error'
  | 'echo_complete'
  | 'confetti_burst'
  | 'star_filling'
  | 'star_awarded'
  | 'stage_completed'
  | 'ui_tap';

const CIRCUIT_PRELOAD_CUES: SoundCueKey[] = [
  'tile_rotate',
  'circuit_connect',
  'bulb_activate',
  'confetti_burst',
  'star_fill',
  'star_reward',
  'button_tap',
  'exercise_complete',
];

const ECHO_PRELOAD_CUES: SoundCueKey[] = [
  'echo_dissolve',
  'echo_error',
  'echo_complete',
  'confetti_burst',
  'star_fill',
  'star_reward',
  'button_tap',
  'exercise_complete',
];

const EVENT_TO_CUE: Record<GameSoundEvent, SoundCueKey | null> = {
  tile_rotated: 'tile_rotate',
  connection_created: 'circuit_connect',
  // Intentional silence on disconnect so breaking a loop feels crisp, not noisy
  connection_broken: null,
  circuit_completed: 'bulb_activate',
  echo_node: 'echo_node',
  echo_dissolve: 'echo_dissolve',
  echo_error: 'echo_error',
  echo_complete: 'echo_complete',
  confetti_burst: 'confetti_burst',
  star_filling: 'star_fill',
  star_awarded: 'star_reward',
  stage_completed: 'exercise_complete',
  ui_tap: 'button_tap',
};

const EVENT_MIN_INTERVAL_MS: Partial<Record<GameSoundEvent, number>> = {
  tile_rotated: 45,
  connection_created: 140,
  echo_node: 35,
  ui_tap: 45,
};

/**
 * Semantic game audio adapter decoupled from individual MP3 filenames.
 * Respects global soundController mute state and throttles rapid taps.
 */
export const gameAudio = {
  preloadCircuitSounds(): Promise<void> {
    return soundController.preloadCues(CIRCUIT_PRELOAD_CUES);
  },

  async preloadEchoSounds(): Promise<void> {
    await Promise.all([
      soundController.preloadCues(ECHO_PRELOAD_CUES),
      soundController.preloadPolyphonicCue('echo_node', 3),
    ]);
  },

  playEchoNode(playbackRate?: number): void {
    soundController.playPolyphonic('echo_node', {
      voices: 3,
      minIntervalMs: EVENT_MIN_INTERVAL_MS.echo_node,
      playbackRate: playbackRate ?? 1.0,
      preservePitch: false,
    });
  },

  setMuted(muted: boolean): void {
    soundController.setMuted(muted);
  },

  play(event: GameSoundEvent, options?: { starIndex?: number }): void {
    const cue = EVENT_TO_CUE[event];
    if (!cue) return;

    // Gentle rising musical pitch across earned stars 1 -> 2 -> 3
    let playbackRate: number | undefined;
    if (
      (event === 'star_awarded' || event === 'star_filling') &&
      options?.starIndex !== undefined
    ) {
      const rates = [1.0, 1.07, 1.15];
      playbackRate = rates[Math.min(Math.max(0, options.starIndex), 2)];
    }

    soundController.play(cue, {
      minIntervalMs: EVENT_MIN_INTERVAL_MS[event],
      playbackRate,
    });
  },

  stopEvent(event: GameSoundEvent, fadeMs = 160): void {
    const cue = EVENT_TO_CUE[event];
    if (!cue) return;
    soundController.fadeOut(cue, fadeMs);
  },
};
