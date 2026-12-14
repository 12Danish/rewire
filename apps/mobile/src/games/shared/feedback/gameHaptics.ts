import {
  triggerErrorHaptic,
  triggerLightHaptic,
  triggerMediumHaptic,
  triggerSelectionHaptic,
  triggerSuccessHaptic,
} from '@/lib/haptics';

export type GameHapticEvent =
  | 'selection'
  | 'light_impact'
  | 'medium_impact'
  | 'success'
  | 'error'
  | 'reward';

/**
 * Non-blocking semantic haptic feedback adapter.
 * Always fires-and-forgets so touch interactions never await native promises.
 */
export const gameHaptics = {
  trigger(event: GameHapticEvent, reducedMotion = false): void {
    switch (event) {
      case 'selection':
        void triggerSelectionHaptic(reducedMotion);
        return;
      case 'light_impact':
      case 'reward':
        void triggerLightHaptic(reducedMotion);
        return;
      case 'medium_impact':
        void triggerMediumHaptic(reducedMotion);
        return;
      case 'success':
        void triggerSuccessHaptic(reducedMotion);
        return;
      case 'error':
        void triggerErrorHaptic(reducedMotion);
        return;
    }
  },
};
