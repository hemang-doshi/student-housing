import type { AccommodationType } from '@matching/types';

import { Chip, ChipRow } from '@/components/ui';
import { useOnboardingDraft } from '@/onboarding/draft';
import { ACCOMMODATION_LABELS } from '@/onboarding/constants';
import { StepScaffold } from '@/onboarding/StepScaffold';


export default function Accommodation() {
  const { draft, set } = useOnboardingDraft();
  const t = draft.accommodationTypes;
  const toggle = (id: AccommodationType) => set({ accommodationTypes: t.includes(id) ? t.filter((x) => x !== id) : [...t, id] });
  return (
    <StepScaffold step="accommodation" title="What kind of place?" subtitle="Pick all that work for you." canContinue={t.length > 0}>
      <ChipRow>
        {(Object.keys(ACCOMMODATION_LABELS) as AccommodationType[]).map((id) => (
          <Chip key={id} label={ACCOMMODATION_LABELS[id]} selected={t.includes(id)} onPress={() => toggle(id)} />
        ))}
      </ChipRow>
    </StepScaffold>
  );
}
