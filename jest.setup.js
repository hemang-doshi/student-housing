jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(() => Promise.resolve()),
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}));
// Reanimated's bundled mock crashes on 4.7 under jest-expo, so tests get a minimal stand-in:
// animated components render as plain views and animations resolve to their target value.
jest.mock('react-native-reanimated', () => {
  const RN = require('react-native');
  const id = (v) => v;
  const builder = () => { const b = new Proxy({}, { get: () => () => b }); return b; };
  const Animated = { View: RN.View, Text: RN.Text, ScrollView: RN.ScrollView, FlatList: RN.FlatList, Image: RN.Image,
    createAnimatedComponent: id };
  return {
    __esModule: true, default: Animated, ...Animated,
    useSharedValue: (v) => { const sv = { value: v, get: () => sv.value, set: (n) => { sv.value = n; } }; return sv; }, useAnimatedStyle: (f) => f(), useDerivedValue: (f) => ({ value: f() }),
    useAnimatedReaction: () => {}, useReducedMotion: () => false,
    withTiming: id, withSpring: id, withDelay: (_d, v) => v, withRepeat: id, withSequence: (...v) => v[v.length - 1],
    runOnJS: (f) => f, Easing: new Proxy({}, { get: () => id }),
    FadeIn: builder(), FadeInDown: builder(), FadeInUp: builder(), ZoomIn: builder(), FadeOut: builder(),
  };
});
