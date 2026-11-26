import type { ReactNode } from 'react';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

export const SWIPE_THRESHOLD = 120;

/** Drag left to pass, right to like. Snaps back below the threshold. */
export function SwipeableCard({ children, onSwipe }: { children: ReactNode; onSwipe(dir: 'like' | 'pass'): void }) {
  const x = useSharedValue(0);
  const pan = Gesture.Pan()
    .onUpdate((e) => { x.value = e.translationX; })
    .onEnd((e) => {
      if (Math.abs(e.translationX) > SWIPE_THRESHOLD) runOnJS(onSwipe)(e.translationX > 0 ? 'like' : 'pass');
      x.value = withSpring(0);
    });
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { rotate: `${x.value / 25}deg` }] }));
  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[{ flex: 1 }, style]}>{children}</Animated.View>
    </GestureDetector>
  );
}
