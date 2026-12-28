import type { ReactNode } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS, useAnimatedReaction, useAnimatedStyle, useSharedValue, withSpring, withTiming,
} from 'react-native-reanimated';

import { haptics } from '@/lib/haptics';
import { tokens } from '@/theme/tokens';

import { stampOpacity, SWIPE_THRESHOLD } from './swipeMath';

export { SWIPE_THRESHOLD };

/**
 * Drag right to like, left to pass.
 * - A LIKE / PASS stamp fades in as you drag, so the outcome is visible before you let go.
 * - A haptic tick marks the moment you cross the commit threshold.
 * - Committed cards fly off along the drag direction; anything short of the threshold springs back,
 *   and you can grab the card again mid-spring (interruptible motion).
 * - The card tilts around the point under your finger (origin awareness).
 */
export function SwipeableCard({ children, onSwipe }: { children: ReactNode; onSwipe(dir: 'like' | 'pass'): void }) {
  const { width } = useWindowDimensions();
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const grabbedTop = useSharedValue(true);

  useAnimatedReaction(
    () => Math.abs(x.get()) >= SWIPE_THRESHOLD,
    (past, was) => { if (past && was === false) runOnJS(haptics.threshold)(); },
  );

  const pan = Gesture.Pan()
    .onBegin((e) => { grabbedTop.set(e.y < 260); })
    .onUpdate((e) => { x.set(e.translationX); y.set(e.translationY * 0.25); })
    .onEnd((e) => {
      const fling = Math.abs(e.velocityX) > 900;
      if (Math.abs(e.translationX) > SWIPE_THRESHOLD || (fling && Math.sign(e.velocityX) === Math.sign(e.translationX))) {
        const dir = e.translationX > 0 ? 'like' : 'pass';
        x.set(withTiming(Math.sign(e.translationX) * width * 1.5, { duration: tokens.motion.slow }, () => runOnJS(onSwipe)(dir)));
      } else {
        x.set(withSpring(0, { damping: 15, stiffness: 180 }));
        y.set(withSpring(0, { damping: 15, stiffness: 180 }));
      }
    });

  const card = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.get() }, { translateY: y.get() },
      { rotate: `${(grabbedTop.get() ? 1 : -1) * x.get() / 22}deg` },
    ],
  }));
  const like = useAnimatedStyle(() => ({ opacity: stampOpacity(x.get(), 'like') }));
  const pass = useAnimatedStyle(() => ({ opacity: stampOpacity(x.get(), 'pass') }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[{ flex: 1 }, card]}>
        {children}
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Animated.View style={[styles.stamp, styles.likeStamp, like]}><Text style={[styles.stampText, { color: tokens.colors.success }]}>LIKE</Text></Animated.View>
          <Animated.View style={[styles.stamp, styles.passStamp, pass]}><Text style={[styles.stampText, { color: tokens.colors.danger }]}>PASS</Text></Animated.View>
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  stamp: { position: 'absolute', top: 28, borderWidth: 3, borderRadius: tokens.radii.sm, paddingHorizontal: 10, paddingVertical: 2, backgroundColor: 'rgba(255,255,255,0.85)' },
  likeStamp: { left: 24, borderColor: tokens.colors.success, transform: [{ rotate: '-14deg' }] },
  passStamp: { right: 24, borderColor: tokens.colors.danger, transform: [{ rotate: '14deg' }] },
  stampText: { fontSize: 28, fontFamily: tokens.fonts.display, letterSpacing: 2 },
});
