import { Chip, ChipRow } from '@/components/ui';
import { AREAS, UNIVERSITIES } from '@/lib/reference';
import { useOnboardingDraft } from '@/onboarding/draft';
import { locationSchema } from '@/onboarding/schemas';
import { Question, StepScaffold } from '@/onboarding/StepScaffold';

export default function Location() {
  const { draft, set } = useOnboardingDraft();
  const uni = UNIVERSITIES.find((u) => u.id === draft.universityId);
  const toggle = (id: string) => set({ areas: draft.areas.includes(id) ? draft.areas.filter((a) => a !== id) : [...draft.areas, id] });
  const toggleNear = () => {
    const on = !draft.nearUniversity;
    const near = uni?.nearAreas ?? [];
    set({ nearUniversity: on, areas: on ? Array.from(new Set([...draft.areas, ...near])) : draft.areas });
  };
  return (
    <StepScaffold step="location" title="Where do you want to live?" subtitle="Bengaluru · pick your preferred areas."
      canContinue={locationSchema.safeParse({ areas: draft.areas, nearUniversity: draft.nearUniversity }).success}>
      {uni ? (
        <Question label="Quick pick">
          <ChipRow><Chip label={`📍 Near ${uni.name}`} selected={draft.nearUniversity} onPress={toggleNear} /></ChipRow>
        </Question>
      ) : null}
      <Question label="Preferred areas">
        <ChipRow>{AREAS.map((a) => <Chip key={a.id} label={a.name} selected={draft.areas.includes(a.id)} onPress={() => toggle(a.id)} />)}</ChipRow>
      </Question>
    </StepScaffold>
  );
}
