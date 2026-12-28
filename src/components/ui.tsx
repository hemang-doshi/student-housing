import { SymbolView, type SFSymbol } from 'expo-symbols';
import materialRegular from 'expo-symbols/androidWeights/regular';
import materialSemiBold from 'expo-symbols/androidWeights/semiBold';
import { type ReactNode, useEffect } from 'react';
import {
  ActivityIndicator, type ColorValue, Pressable, type PressableProps, ScrollView, type StyleProp, StyleSheet, Text, TextInput, type TextInputProps, View,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { haptics } from '@/lib/haptics';

import { MATERIAL } from './icons';
import { tokens } from '@/theme/tokens';

const c = tokens.colors;

export function Screen({ children, scroll = false, style }: { children: ReactNode; scroll?: boolean; style?: ViewStyle }) {
  return (
    <SafeAreaView style={[styles.screen, style]} edges={['top', 'left', 'right']}>
      {scroll ? <ScrollView contentContainerStyle={styles.pad} keyboardShouldPersistTaps="handled">{children}</ScrollView>
        : <View style={[styles.pad, { flex: 1 }]}>{children}</View>}
    </SafeAreaView>
  );
}

export function Title({ children }: { children: ReactNode }) {
  return <Text style={styles.title} accessibilityRole="header">{children}</Text>;
}
export function Subtitle({ children }: { children: ReactNode }) {
  return <Text style={styles.subtitle}>{children}</Text>;
}
export function Body({ children, muted }: { children: ReactNode; muted?: boolean }) {
  return <Text style={[styles.body, muted && { color: c.muted }]}>{children}</Text>;
}

/** SF Symbol with a text fallback, so icons match the weight of the text beside them. */
export function Icon({ name, size = 20, color = c.text, weight = 'semibold', fallback }: {
  name: SFSymbol; size?: number; color?: ColorValue; weight?: 'regular' | 'medium' | 'semibold' | 'bold'; fallback?: string;
}) {
  const android = MATERIAL[name];
  return (
    <SymbolView name={android ? { ios: name, android } : name} size={size} tintColor={color}
      weight={{ ios: weight, android: weight === 'regular' ? materialRegular : materialSemiBold }}
      fallback={fallback ? <Text style={{ fontSize: size * 0.9, color }}>{fallback}</Text> : null} />
  );
}

/**
 * Pressable that shrinks slightly while held: immediate, physical feedback (Doherty threshold)
 * without a heavy animation on something people tap all the time.
 */
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function PressableScale({ children, style, onPressIn, onPressOut, scaleTo = 0.97, ...props }: Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>; scaleTo?: number; children: ReactNode;
}) {
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.get() }] }));
  return (
    <AnimatedPressable
      {...props}
      style={[style, anim]}
      onPressIn={(e) => { s.set(withTiming(scaleTo, { duration: tokens.motion.fast })); onPressIn?.(e); }}
      onPressOut={(e) => { s.set(withTiming(1, { duration: tokens.motion.base })); onPressOut?.(e); }}
    >
      {children}
    </AnimatedPressable>
  );
}

export function Button({ label, onPress, variant = 'primary', disabled, loading, testID, icon }: {
  label: string; onPress(): void; variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'inverse'; disabled?: boolean; loading?: boolean;
  testID?: string; icon?: SFSymbol;
}) {
  const bg = variant === 'primary' ? c.primary : variant === 'danger' ? c.danger : variant === 'secondary' ? c.surface : 'transparent';
  // 'inverse' is a text button for coloured backgrounds, where ghost's purple text would vanish.
  const fg = variant === 'primary' || variant === 'danger' || variant === 'inverse' ? c.primaryText : c.primary;
  const inactive = disabled || loading;
  return (
    <PressableScale
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled), busy: Boolean(loading) }}
      onPress={() => { if (variant === 'primary' || variant === 'danger') haptics.tap(); onPress(); }}
      disabled={inactive}
      style={[styles.button, { backgroundColor: bg, opacity: disabled ? 0.45 : 1 },
        variant === 'secondary' && { borderWidth: 1, borderColor: c.border }]}
    >
      {loading ? <ActivityIndicator color={fg} /> : (
        <View style={styles.buttonInner}>
          {icon ? <Icon name={icon} size={17} color={fg} /> : null}
          <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>
        </View>
      )}
    </PressableScale>
  );
}

export function Field({ label, error, ...props }: TextInputProps & { label: string; error?: string }) {
  return (
    <View style={{ marginBottom: tokens.spacing.lg }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={error}
        placeholderTextColor={c.muted}
        style={[styles.input, error && { borderColor: c.danger }]}
        {...props}
      />
      {error ? <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text> : null}
    </View>
  );
}

export function Chip({ label, selected, onPress, disabled }: { label: string; selected?: boolean; onPress?(): void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      onPress={onPress && (() => { haptics.select(); onPress(); })}
      disabled={disabled}
      hitSlop={4}
      style={({ pressed }) => [styles.chip, selected && styles.chipOn, disabled && { opacity: 0.45 }, pressed && { opacity: 0.7 }]}
    >
      {selected ? <Icon name="checkmark" size={12} color={c.primary} weight="bold" fallback="✓" /> : null}
      <Text style={[styles.chipText, selected && { color: c.primary, fontFamily: tokens.fonts.bodyBold }]}>{label}</Text>
    </Pressable>
  );
}

export function ChipRow({ children }: { children: ReactNode }) {
  return <View style={styles.chipRow}>{children}</View>;
}

export function ErrorText({ children }: { children: ReactNode }) {
  return children ? <Text style={styles.error} accessibilityLiveRegion="polite">{children}</Text> : null;
}

/**
 * Placeholder block shown while content loads, so the screen is never blank and the layout
 * doesn't jump when data arrives. Pulses gently; holds still when Reduce Motion is on.
 */
export function Skeleton({ width = '100%', height = 16, radius = tokens.radii.sm, style }: {
  width?: number | `${number}%`; height?: number; radius?: number; style?: ViewStyle;
}) {
  const reduce = useReducedMotion();
  const o = useSharedValue(1);
  useEffect(() => {
    if (!reduce) o.set(withRepeat(withSequence(withTiming(0.5, { duration: 700 }), withTiming(1, { duration: 700 })), -1));
  }, [o, reduce]);
  const anim = useAnimatedStyle(() => ({ opacity: o.get() }));
  return <Animated.View style={[{ width, height, borderRadius: radius, backgroundColor: c.skeleton }, anim, style]} />;
}

/** Full-page placeholder for detail screens: hero image, title, a few lines. */
export function DetailSkeleton({ round = false }: { round?: boolean }) {
  return (
    <SafeAreaView style={styles.screen} accessibilityLabel="Loading">
      <View style={[styles.pad, round && { alignItems: 'center' }]}>
        {round ? <Skeleton width={120} height={120} radius={60} /> : <Skeleton height={240} radius={tokens.radii.lg} />}
        <Skeleton width="65%" height={24} />
        <Skeleton width="40%" />
        <Skeleton width="90%" />
        <Skeleton width="80%" />
      </View>
    </SafeAreaView>
  );
}

/** Empty states say what's missing, why, and offer the next step. */
type EmptyAction = { label: string; onPress(): void; loading?: boolean };

export function EmptyState({ icon, title, body, action, secondary }: {
  icon: SFSymbol; title: string; body?: string; action?: EmptyAction; secondary?: EmptyAction;
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}><Icon name={icon} size={28} color={c.primary} /></View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {body ? <Text style={styles.emptyBody}>{body}</Text> : null}
      {action ? (
        <View style={{ alignSelf: 'stretch', marginTop: tokens.spacing.sm, gap: tokens.spacing.xs }}>
          <Button label={action.label} variant="secondary" onPress={action.onPress} loading={action.loading} />
          {secondary ? <Button label={secondary.label} variant="ghost" onPress={secondary.onPress} loading={secondary.loading} /> : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  pad: { padding: tokens.spacing.xl, gap: tokens.spacing.md },
  title: { fontSize: 26, lineHeight: 30, fontFamily: tokens.fonts.display, color: c.text, letterSpacing: -0.5 },
  subtitle: { fontFamily: tokens.fonts.body, fontSize: tokens.font.body, color: c.muted, marginBottom: tokens.spacing.sm },
  body: { fontFamily: tokens.fonts.body, fontSize: tokens.font.body, color: c.text, lineHeight: 22 },
  // minHeight (not height) so labels grow with Dynamic Type instead of clipping.
  button: { minHeight: 52, borderRadius: tokens.radii.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: tokens.spacing.lg, paddingVertical: tokens.spacing.sm },
  buttonInner: { flexDirection: 'row', alignItems: 'center', gap: tokens.spacing.sm },
  buttonText: { fontSize: tokens.font.body, fontFamily: tokens.fonts.bodyBold },
  label: { fontSize: tokens.font.small, fontFamily: tokens.fonts.bodySemibold, color: c.muted, marginBottom: tokens.spacing.xs },
  input: { minHeight: 50, borderWidth: 1, borderColor: c.border, borderRadius: tokens.radii.md, backgroundColor: c.surface,
    paddingHorizontal: tokens.spacing.md, paddingVertical: tokens.spacing.sm, fontSize: tokens.font.body, fontFamily: tokens.fonts.body, color: c.text },
  error: { fontFamily: tokens.fonts.body, color: c.danger, fontSize: tokens.font.small, marginTop: tokens.spacing.xs },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingVertical: 8, paddingHorizontal: 14,
    borderRadius: tokens.radii.pill, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface },
  chipOn: { backgroundColor: c.primarySoft, borderColor: c.primary },
  chipText: { fontSize: 15, color: c.text, fontFamily: tokens.fonts.bodyMedium },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.spacing.sm },
  empty: { alignItems: 'center', gap: tokens.spacing.sm, paddingVertical: tokens.spacing.xxl, paddingHorizontal: tokens.spacing.lg },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: tokens.spacing.xs },
  emptyTitle: { fontSize: 20, fontFamily: tokens.fonts.displayBold, color: c.text, textAlign: 'center' },
  emptyBody: { fontFamily: tokens.fonts.body, fontSize: tokens.font.body, color: c.muted, textAlign: 'center', lineHeight: 22 },
});
