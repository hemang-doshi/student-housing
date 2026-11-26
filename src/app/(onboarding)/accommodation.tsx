import type { AccommodationType } from '@matching/types';

import { Chip, ChipRow } from '@/components/ui';
import { useOnboardingDraft } from '@/onboarding/draft';
import { StepScaffold } from '@/onboarding/StepScaffold';

export const ACCOMMODATION_LABELS: Record<AccommodationType, string> = {
  private_room: 'Private room', shared_room: 'Shared room', studio: 'Studio', '1bhk': '1 BHK', '2bhk': '2 BHK',
  '3bhk': '3 BHK', '4bhk_plus': '4+ BHK', pg: 'PG / co-living',
};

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
