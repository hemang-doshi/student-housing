import type { Personality } from '@matching/types';
import { Pressable, StyleSheet, Text } from 'react-native';

import { useOnboardingDraft } from '@/onboarding/draft';
import { StepScaffold } from '@/onboarding/StepScaffold';
import { tokens } from '@/theme/tokens';

const OPTIONS: { id: Personality; text: string }[] = [
  { id: 'quiet_space', text: '“My home is my quiet space.”' },
  { id: 'hang_out', text: '“I like hanging out with my flatmates.”' },
  { id: 'balance', text: '“I want a balance.”' },
];

export default function PersonalityStep() {
  const { draft, set } = useOnboardingDraft();
  return (
    <StepScaffold step="personality" title="Which sounds most like you?" canContinue={Boolean(draft.personality)}>
      {OPTIONS.map((o) => (
        <Pressable key={o.id} onPress={() => set({ personality: o.id })} accessibilityRole="button" accessibilityState={{ selected: draft.personality === o.id }}
          style={[styles.card, draft.personality === o.id && styles.selected]}>
          <Text style={styles.text}>{o.text}</Text>
        </Pressable>
      ))}
    </StepScaffold>
  );
}

const styles = StyleSheet.create({
  card: { padding: tokens.spacing.xl, borderRadius: tokens.radii.lg, borderWidth: 1, borderColor: tokens.colors.border, backgroundColor: tokens.colors.surface },
  selected: { borderColor: tokens.colors.primary, borderWidth: 2 },
  text: { fontSize: 18, fontFamily: tokens.fonts.bodySemibold, color: tokens.colors.text },
});
