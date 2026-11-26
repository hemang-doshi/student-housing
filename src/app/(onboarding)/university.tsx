import { useMemo, useState } from 'react';

import { Chip, ChipRow, Field } from '@/components/ui';
import { UNIVERSITIES } from '@/lib/reference';
import { useOnboardingDraft } from '@/onboarding/draft';
import { universitySchema } from '@/onboarding/schemas';
import { Question, StepScaffold } from '@/onboarding/StepScaffold';

const thisYear = new Date().getFullYear();
const GRAD_YEARS = Array.from({ length: 6 }, (_, i) => thisYear + i);

export default function UniversityStep() {
  const { draft, set } = useOnboardingDraft();
  const [q, setQ] = useState('');
  const list = useMemo(() => UNIVERSITIES.filter((u) => u.name.toLowerCase().includes(q.trim().toLowerCase())), [q]);
  const ok = universitySchema.safeParse({ universityId: draft.universityId, course: draft.course, studyYear: draft.studyYear, graduationYear: draft.graduationYear }).success;

  return (
    <StepScaffold step="university" title="Where are you studying?" canContinue={ok}>
      <Field label="Search university" value={q} onChangeText={setQ} placeholder="e.g. Christ University" />
      <ChipRow>
        {list.map((u) => <Chip key={u.id} label={u.name} selected={draft.universityId === u.id} onPress={() => set({ universityId: u.id })} />)}
      </ChipRow>
      <Field label="Course" value={draft.course} onChangeText={(course) => set({ course })} placeholder="e.g. BCom, BTech CSE" />
      <Question label="Year">
        <ChipRow>{[1, 2, 3, 4, 5].map((y) => <Chip key={y} label={`Year ${y}`} selected={draft.studyYear === y} onPress={() => set({ studyYear: y })} />)}</ChipRow>
      </Question>
      <Question label="Expected graduation">
        <ChipRow>{GRAD_YEARS.map((y) => <Chip key={y} label={String(y)} selected={draft.graduationYear === y} onPress={() => set({ graduationYear: y })} />)}</ChipRow>
      </Question>
    </StepScaffold>
  );
}
