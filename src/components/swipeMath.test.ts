import { stampOpacity, SWIPE_THRESHOLD } from './swipeMath';

describe('stampOpacity', () => {
  it('is hidden at rest and for the opposite direction', () => {
    expect(stampOpacity(0, 'like')).toBe(0);
    expect(stampOpacity(-80, 'like')).toBe(0);
    expect(stampOpacity(80, 'pass')).toBe(0);
  });
  it('fades in with drag distance and is fully shown at the commit threshold', () => {
    expect(stampOpacity(SWIPE_THRESHOLD / 2, 'like')).toBeCloseTo(0.5);
    expect(stampOpacity(SWIPE_THRESHOLD, 'like')).toBe(1);
    expect(stampOpacity(-SWIPE_THRESHOLD * 2, 'pass')).toBe(1);
  });
});
