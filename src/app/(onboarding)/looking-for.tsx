import { Chip, ChipRow } from '@/components/ui';
import { useOnboardingDraft } from '@/onboarding/draft';
import { lookingForSchema } from '@/onboarding/schemas';
import { StepScaffold } from '@/onboarding/StepScaffold';
import type { LookingFor } from '@/onboarding/types';

const OPTIONS: { id: LookingFor; label: string }[] = [
  { id: 'room', label: '🏠 A room' },
  { id: 'apartment', label: '🏡 A whole apartment' },
  { id: 'flatmates', label: '❤️ Flatmates' },
];

export default function LookingForStep() {
  const { draft, set } = useOnboardingDraft();
  const toggle = (id: LookingFor) =>
    set({ lookingFor: draft.lookingFor.includes(id) ? draft.lookingFor.filter((x) => x !== id) : [...draft.lookingFor, id] });
  return (
    <StepScaffold step="looking-for" title="What are you looking for?" subtitle="Pick as many as you like."
      canContinue={lookingForSchema.safeParse({ lookingFor: draft.lookingFor }).success}>
      <ChipRow>
        {OPTIONS.map((o) => <Chip key={o.id} label={o.label} selected={draft.lookingFor.includes(o.id)} onPress={() => toggle(o.id)} />)}
      </ChipRow>
    </StepScaffold>
  );
}
