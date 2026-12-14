import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import {
  REDUCED_TIMELINE_MS,
  TIMELINE_MS,
} from '@/features/awakening/constants';
import { TimelineCueId } from '@/features/awakening/types';

interface UseAwakeningTimelineOptions {
  ready: boolean;
  reducedMotion: boolean;
  onCue: (cue: TimelineCueId) => void;
  onPauseAudio?: () => void;
}

interface ScheduledCue {
  id: TimelineCueId;
  atMs: number;
}

const NORMAL_CUES: ScheduledCue[] = [
  { id: 'wordmark_sweep', atMs: TIMELINE_MS.WORDMARK_HOLD_END },
  { id: 'scene_swoosh', atMs: TIMELINE_MS.THOUGHT_SWIPE_START },
  { id: 'noodle_pop', atMs: TIMELINE_MS.NOODLE_ENTER },
  { id: 'noodle_idle', atMs: TIMELINE_MS.NOODLE_IDLE_GESTURE },
  { id: 'noodle_crouch', atMs: TIMELINE_MS.NOODLE_CROUCH_START },
  { id: 'noodle_jump', atMs: TIMELINE_MS.NOODLE_JUMP_LAUNCH },
  { id: 'noodle_fall', atMs: TIMELINE_MS.NOODLE_FALL_START },
  { id: 'natural_ignite', atMs: TIMELINE_MS.NEURAL_AUDIO_START },
  { id: 'noodle_fall_fade', atMs: TIMELINE_MS.NOODLE_FALL_FADE },
  { id: 'neural_haptic', atMs: TIMELINE_MS.NEURAL_IGNITE_START + 50 },
  { id: 'cta_arrive', atMs: TIMELINE_MS.CTA_ENTER },
  { id: 'sequence_complete', atMs: TIMELINE_MS.SEQUENCE_COMPLETE },
];

const REDUCED_CUES: ScheduledCue[] = [
  { id: 'wordmark_sweep', atMs: REDUCED_TIMELINE_MS.WORDMARK_FADE_START },
  { id: 'noodle_pop', atMs: REDUCED_TIMELINE_MS.NOODLE_START },
  { id: 'natural_ignite', atMs: REDUCED_TIMELINE_MS.NEURAL_START },
  { id: 'cta_arrive', atMs: REDUCED_TIMELINE_MS.CTA_ENTER },
  { id: 'sequence_complete', atMs: REDUCED_TIMELINE_MS.SEQUENCE_COMPLETE },
];

export function useAwakeningTimeline({
  ready,
  reducedMotion,
  onCue,
  onPauseAudio,
}: UseAwakeningTimelineOptions) {
  const elapsedMs = useSharedValue(0);
  const [isCtaVisible, setIsCtaVisible] = useState(false);
  const [isComplete, setIsComplete] = useState(false);

  const onCueRef = useRef(onCue);
  onCueRef.current = onCue;

  const onPauseAudioRef = useRef(onPauseAudio);
  onPauseAudioRef.current = onPauseAudio;

  const firedCuesRef = useRef<Set<TimelineCueId>>(new Set());
  const rafRef = useRef<number | null>(null);
  const accumulatedMsRef = useRef(0);
  const lastFrameTimeRef = useRef<number | null>(null);
  const pausedRef = useRef(false);
  const stoppedRef = useRef(false);

  const totalDuration = reducedMotion
    ? REDUCED_TIMELINE_MS.SEQUENCE_COMPLETE
    : TIMELINE_MS.SEQUENCE_COMPLETE;
  const ctaAtMs = reducedMotion
    ? REDUCED_TIMELINE_MS.CTA_ENTER
    : TIMELINE_MS.CTA_ENTER;
  const cues = reducedMotion ? REDUCED_CUES : NORMAL_CUES;

  const stopTimeline = useCallback(() => {
    stoppedRef.current = true;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!ready || stoppedRef.current) return;

    const tick = (now: number) => {
      if (stoppedRef.current) return;

      if (pausedRef.current) {
        lastFrameTimeRef.current = now;
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      if (lastFrameTimeRef.current === null) {
        lastFrameTimeRef.current = now;
      }
      // Clamp frame delta to avoid giant skips if JS thread momentarily stalls
      const delta = Math.min(64, Math.max(0, now - lastFrameTimeRef.current));
      lastFrameTimeRef.current = now;

      accumulatedMsRef.current = Math.min(
        totalDuration,
        accumulatedMsRef.current + delta
      );
      const current = accumulatedMsRef.current;
      elapsedMs.value = current;

      for (let i = 0; i < cues.length; i += 1) {
        const cue = cues[i];
        if (current >= cue.atMs && !firedCuesRef.current.has(cue.id)) {
          firedCuesRef.current.add(cue.id);
          if (cue.id === 'cta_arrive') {
            setIsCtaVisible(true);
          }
          if (cue.id === 'sequence_complete') {
            setIsComplete(true);
          }
          onCueRef.current(cue.id);
        }
      }

      if (current < totalDuration) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    if (accumulatedMsRef.current >= ctaAtMs) {
      setIsCtaVisible(true);
    }

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [ready, totalDuration, ctaAtMs, cues, elapsedMs]);

  useEffect(() => {
    const handleAppState = (nextState: AppStateStatus) => {
      if (nextState === 'background' || nextState === 'inactive') {
        pausedRef.current = true;
        onPauseAudioRef.current?.();
      } else if (nextState === 'active') {
        pausedRef.current = false;
        lastFrameTimeRef.current = null;
      }
    };

    const sub = AppState.addEventListener('change', handleAppState);
    return () => sub.remove();
  }, []);

  return {
    elapsedMs,
    isCtaVisible,
    isComplete,
    stopTimeline,
  };
}
