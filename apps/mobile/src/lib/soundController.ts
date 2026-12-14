import {
  AudioPlayer,
  createAudioPlayer,
  preload,
  setAudioModeAsync,
} from 'expo-audio';

import {
  SOUND_SOURCES,
  SOUND_VOLUMES,
} from '@/features/awakening/constants';
import { SoundCueKey } from '@/features/awakening/types';

class SoundController {
  private players = new Map<SoundCueKey, AudioPlayer>();
  private fadeTimers = new Map<SoundCueKey, ReturnType<typeof setInterval>>();
  private muted = false;
  private initialized = false;
  private preloadPromise: Promise<void> | null = null;

  async preloadAll(): Promise<void> {
    if (this.preloadPromise) {
      return this.preloadPromise;
    }

    this.preloadPromise = this._doPreloadAll();
    return this.preloadPromise;
  }

  private async _doPreloadAll(): Promise<void> {
    try {
      await setAudioModeAsync({
        playsInSilentMode: true,
        interruptionMode: 'mixWithOthers',
        shouldPlayInBackground: false,
      });
    } catch {
      // ignore on platforms where audio mode configuration is unsupported (e.g., Web)
    }

    const keys = Object.keys(SOUND_SOURCES) as SoundCueKey[];
    await Promise.all(
      keys.map(async (key) => {
        const source = SOUND_SOURCES[key];
        try {
          await preload(source);
        } catch {
          // non-fatal: player still loads on creation
        }

        if (!this.players.has(key)) {
          try {
            const player = createAudioPlayer(source);
            player.volume = SOUND_VOLUMES[key];
            player.muted = this.muted;
            this.players.set(key, player);
          } catch {
            // ignore player creation failure on constrained environments
          }
        }
      })
    );

    this.initialized = true;
  }

  private getOrCreatePlayer(key: SoundCueKey): AudioPlayer | null {
    const existing = this.players.get(key);
    if (existing) return existing;

    try {
      const player = createAudioPlayer(SOUND_SOURCES[key]);
      player.volume = SOUND_VOLUMES[key];
      player.muted = this.muted;
      this.players.set(key, player);
      return player;
    } catch {
      return null;
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.players.forEach((player) => {
      try {
        player.muted = muted;
      } catch {
        // ignore disposed player
      }
    });
  }

  isMuted(): boolean {
    return this.muted;
  }

  isReady(): boolean {
    return this.initialized;
  }

  play(key: SoundCueKey): void {
    if (this.muted) return;

    this.clearFadeTimer(key);
    const player = this.getOrCreatePlayer(key);
    if (!player) return;

    try {
      player.volume = SOUND_VOLUMES[key];
      player.muted = this.muted;
      void player.seekTo(0).catch(() => {});
      player.play();
    } catch {
      // Fail silently (e.g. Web autoplay blocked before first gesture)
    }
  }

  fadeOut(key: SoundCueKey, durationMs = 240): void {
    this.clearFadeTimer(key);
    const player = this.players.get(key);
    if (!player) return;

    const startVol = SOUND_VOLUMES[key];
    const steps = 6;
    const intervalMs = Math.max(20, Math.floor(durationMs / steps));
    let currentStep = 0;

    const timer = setInterval(() => {
      currentStep += 1;
      const ratio = Math.max(0, 1 - currentStep / steps);
      try {
        player.volume = startVol * ratio;
        if (currentStep >= steps) {
          this.clearFadeTimer(key);
          player.pause();
          player.volume = startVol;
        }
      } catch {
        this.clearFadeTimer(key);
      }
    }, intervalMs);

    this.fadeTimers.set(key, timer);
  }

  stopAll(): void {
    this.fadeTimers.forEach((timer) => clearInterval(timer));
    this.fadeTimers.clear();

    this.players.forEach((player, key) => {
      try {
        player.pause();
        player.volume = SOUND_VOLUMES[key];
      } catch {
        // ignore
      }
    });
  }

  dispose(): void {
    this.stopAll();
    this.players.forEach((player) => {
      try {
        player.remove();
      } catch {
        // ignore
      }
    });
    this.players.clear();
    this.initialized = false;
    this.preloadPromise = null;
  }

  private clearFadeTimer(key: SoundCueKey): void {
    const existing = this.fadeTimers.get(key);
    if (existing) {
      clearInterval(existing);
      this.fadeTimers.delete(key);
    }
  }
}

export const soundController = new SoundController();
