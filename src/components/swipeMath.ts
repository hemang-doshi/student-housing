export const SWIPE_THRESHOLD = 120;

/** How visible the LIKE / PASS stamp is for a horizontal drag of `x` points. Runs on the UI thread. */
export function stampOpacity(x: number, dir: 'like' | 'pass') {
  'worklet';
  const d = dir === 'like' ? x : -x;
  if (d <= 0) return 0;
  return Math.min(d / SWIPE_THRESHOLD, 1);
}
