import { type Href, useRouter } from 'expo-router';
import { type ReactNode, useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, ErrorText, Icon } from '@/components/ui';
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
  const total = ONBOARDING_STEPS.length;
  const progress = (index + 1) / total;
  // Goal-gradient effect: the bar grows from the previous step's length, so progress is felt, not just shown.
  const shown = useSharedValue(index / total);
  useEffect(() => { shown.set(withTiming(progress, { duration: tokens.motion.slow })); }, [progress, shown]);
  const barStyle = useAnimatedStyle(() => ({ width: `${shown.get() * 100}%` }));
  const remaining = total - index - 1;

  async function next() {
    if (onNext) return onNext();
    const n = nextStep(step);
    if (n) goToStep(router, n);
  }

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.top}>
        {index > 0 ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} hitSlop={12} style={styles.backBtn}>
            <Icon name="chevron.left" size={16} color={tokens.colors.primary} weight="bold" fallback="‹" />
            <Text style={styles.back}>Back</Text>
          </Pressable>
        ) : <View />}
        <Text style={styles.count}>{`Step ${index + 1} of ${total}`}</Text>
        {onSkip ? <Pressable onPress={onSkip} hitSlop={12} accessibilityRole="button"><Text style={styles.skip}>Skip</Text></Pressable> : <View style={{ minWidth: 40 }} />}
      </View>
      <View style={styles.track} accessibilityRole="progressbar" accessibilityLabel={remaining === 0 ? 'Last step' : `${remaining} steps left`}
        accessibilityValue={{ min: 0, max: total, now: index + 1 }}>
        <Animated.View style={[styles.bar, barStyle]} />
      </View>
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
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: tokens.spacing.xl, minHeight: tokens.hit },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 2, minWidth: 40 },
  count: { color: c.muted, fontSize: tokens.font.small, fontFamily: tokens.fonts.bodySemibold },
  back: { color: c.primary, fontSize: tokens.font.body, fontFamily: tokens.fonts.bodySemibold },
  skip: { color: c.muted, fontSize: tokens.font.body },
  track: { height: 6, backgroundColor: c.skeleton, marginHorizontal: tokens.spacing.xl, borderRadius: 3, overflow: 'hidden' },
  bar: { height: 6, backgroundColor: c.primary, borderRadius: 3 },
  body: { padding: tokens.spacing.xl, gap: tokens.spacing.md },
  title: { fontSize: tokens.font.title, fontFamily: tokens.fonts.display, color: c.text, letterSpacing: -0.4 },
  subtitle: { fontSize: tokens.font.body, color: c.muted, marginBottom: tokens.spacing.sm },
  q: { fontSize: tokens.font.body, fontFamily: tokens.fonts.bodyBold, color: c.text },
  footer: { paddingHorizontal: tokens.spacing.xl, paddingBottom: tokens.spacing.md, gap: tokens.spacing.sm },
});
