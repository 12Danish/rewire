import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

export async function triggerLightHaptic(reducedMotion = false): Promise<void> {
  if (Platform.OS === 'web' || reducedMotion) return;
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    // ignore unsupported devices
  }
}

export async function triggerMediumHaptic(reducedMotion = false): Promise<void> {
  if (Platform.OS === 'web' || reducedMotion) return;
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } catch {
    // ignore unsupported devices
  }
}

export async function triggerSelectionHaptic(
  reducedMotion = false
): Promise<void> {
  if (Platform.OS === 'web' || reducedMotion) return;
  try {
    await Haptics.selectionAsync();
  } catch {
    // ignore unsupported devices
  }
}

export async function triggerSuccessHaptic(
  reducedMotion = false
): Promise<void> {
  if (Platform.OS === 'web' || reducedMotion) return;
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    // ignore unsupported devices
  }
}

export async function triggerErrorHaptic(
  reducedMotion = false
): Promise<void> {
  if (Platform.OS === 'web' || reducedMotion) return;
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  } catch {
    // ignore unsupported devices
  }
}
