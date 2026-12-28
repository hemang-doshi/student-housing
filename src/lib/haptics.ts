import * as Haptics from 'expo-haptics';

/**
 * Haptic feedback vocabulary. Kept small on purpose: the more often an action happens,
 * the lighter its feedback (frequency-of-use rule). Failures are ignored, since haptics are
 * a nicety and some devices and simulators have none.
 */
const quiet = (p: Promise<void>) => { p.catch(() => {}); };

export const haptics = {
  /** Toggling a chip, switching a segment. */
  select: () => quiet(Haptics.selectionAsync()),
  /** Pressing a primary button, saving, liking. */
  tap: () => quiet(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** A swipe crossing its commit threshold. */
  threshold: () => quiet(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  /** The big moments: a match, finishing onboarding. */
  success: () => quiet(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  error: () => quiet(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
};
