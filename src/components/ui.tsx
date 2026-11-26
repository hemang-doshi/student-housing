import type { ReactNode } from 'react';
import {
  ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, type TextInputProps, View, type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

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
  return <Text style={styles.title}>{children}</Text>;
}
export function Subtitle({ children }: { children: ReactNode }) {
  return <Text style={styles.subtitle}>{children}</Text>;
}
export function Body({ children, muted }: { children: ReactNode; muted?: boolean }) {
  return <Text style={[styles.body, muted && { color: c.muted }]}>{children}</Text>;
}

export function Button({ label, onPress, variant = 'primary', disabled, loading, testID }: {
  label: string; onPress(): void; variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; disabled?: boolean; loading?: boolean; testID?: string;
}) {
  const bg = variant === 'primary' ? c.primary : variant === 'danger' ? c.danger : variant === 'secondary' ? c.surface : 'transparent';
  const fg = variant === 'primary' || variant === 'danger' ? c.primaryText : c.primary;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [styles.button, { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 },
        variant === 'secondary' && { borderWidth: 1, borderColor: c.border }]}
    >
      {loading ? <ActivityIndicator color={fg} /> : <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>}
    </Pressable>
  );
}

export function Field({ label, error, ...props }: TextInputProps & { label: string; error?: string }) {
  return (
    <View style={{ marginBottom: tokens.spacing.lg }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput placeholderTextColor={c.muted} style={[styles.input, error && { borderColor: c.danger }]} {...props} />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

export function Chip({ label, selected, onPress, disabled }: { label: string; selected?: boolean; onPress?(): void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      onPress={onPress}
      disabled={disabled}
      style={[styles.chip, selected && { backgroundColor: c.primary, borderColor: c.primary }, disabled && { opacity: 0.45 }]}
    >
      <Text style={[styles.chipText, selected && { color: c.primaryText }]}>{label}</Text>
    </Pressable>
  );
}

export function ChipRow({ children }: { children: ReactNode }) {
  return <View style={styles.chipRow}>{children}</View>;
}

export function ErrorText({ children }: { children: ReactNode }) {
  return children ? <Text style={styles.error}>{children}</Text> : null;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  pad: { padding: tokens.spacing.xl, gap: tokens.spacing.md },
  title: { fontSize: tokens.font.title, fontWeight: '800', color: c.text, letterSpacing: -0.4 },
  subtitle: { fontSize: tokens.font.body, color: c.muted, marginBottom: tokens.spacing.sm },
  body: { fontSize: tokens.font.body, color: c.text, lineHeight: 22 },
  button: { height: 52, borderRadius: tokens.radii.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: tokens.spacing.lg },
  buttonText: { fontSize: tokens.font.body, fontWeight: '700' },
  label: { fontSize: tokens.font.small, fontWeight: '600', color: c.muted, marginBottom: tokens.spacing.xs },
  input: { height: 50, borderWidth: 1, borderColor: c.border, borderRadius: tokens.radii.md, backgroundColor: c.surface,
    paddingHorizontal: tokens.spacing.md, fontSize: tokens.font.body, color: c.text },
  error: { color: c.danger, fontSize: tokens.font.small, marginTop: tokens.spacing.xs },
  chip: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: tokens.radii.pill, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface },
  chipText: { fontSize: 15, color: c.text, fontWeight: '500' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.spacing.sm },
});
