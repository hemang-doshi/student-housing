import { type Href, useRouter } from 'expo-router';
import { type ReactNode, useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, ErrorText } from '@/components/ui';
import { tokens } from '@/theme/tokens';

import { nextStep, ONBOARDING_STEPS, type OnboardingStep, useOnboardingDraft } from './draft';

export function goToStep(router: ReturnType<typeof useRouter>, step: OnboardingStep) {
  router.push(`/(onboarding)/${step}` as Href);
}

export function StepScaffold({ step, title, subtitle, canContinue = true, onNext, nextLabel = 'Continue', onSkip, error, busy, children }: {
  step: OnboardingStep; title: string; subtitle?: string; canContinue?: boolean; onNext?(): void | Promise<void>;
  nextLabel?: string; onSkip?(): void; error?: string | null; busy?: boolean; children: ReactNode;
}) {
  const router = useRouter();
  const setLastStep = useOnboardingDraft((s) => s.setLastStep);
  // Braces matter: persist's set returns a Promise, and an effect may only return a cleanup function.
  useEffect(() => {
    setLastStep(step);
  }, [setLastStep, step]);

  const index = ONBOARDING_STEPS.indexOf(step);
  const progress = (index + 1) / ONBOARDING_STEPS.length;

  async function next() {
    if (onNext) return onNext();
    const n = nextStep(step);
    if (n) goToStep(router, n);
  }

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.top}>
        {index > 0 ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} hitSlop={12}>
            <Text style={styles.back}>‹ Back</Text>
          </Pressable>
        ) : <View />}
        {onSkip ? <Pressable onPress={onSkip} hitSlop={12}><Text style={styles.skip}>Skip</Text></Pressable> : null}
      </View>
      <View style={styles.track}><View style={[styles.bar, { width: `${progress * 100}%` }]} /></View>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        {children}
      </ScrollView>
      <View style={styles.footer}>
        <ErrorText>{error}</ErrorText>
        <Button label={nextLabel} onPress={next} disabled={!canContinue} loading={busy} />
      </View>
    </SafeAreaView>
  );
}

export function Question({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={{ gap: tokens.spacing.sm, marginBottom: tokens.spacing.lg }}>
      <Text style={styles.q}>{label}</Text>
      {children}
    </View>
  );
}

const c = tokens.colors;
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: c.bg },
  top: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: tokens.spacing.xl, paddingVertical: tokens.spacing.sm },
  back: { color: c.primary, fontSize: tokens.font.body, fontWeight: '600' },
  skip: { color: c.muted, fontSize: tokens.font.body },
  track: { height: 4, backgroundColor: c.border, marginHorizontal: tokens.spacing.xl, borderRadius: 2 },
  bar: { height: 4, backgroundColor: c.primary, borderRadius: 2 },
  body: { padding: tokens.spacing.xl, gap: tokens.spacing.md },
  title: { fontSize: tokens.font.title, fontWeight: '800', color: c.text, letterSpacing: -0.4 },
  subtitle: { fontSize: tokens.font.body, color: c.muted, marginBottom: tokens.spacing.sm },
  q: { fontSize: tokens.font.body, fontWeight: '700', color: c.text },
  footer: { paddingHorizontal: tokens.spacing.xl, paddingBottom: tokens.spacing.md, gap: tokens.spacing.sm },
});
