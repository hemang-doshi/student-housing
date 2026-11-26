import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform } from 'react-native';

import { Button, Chip, ChipRow } from '@/components/ui';
import { formatMonth } from '@/lib/format';
import { useOnboardingDraft } from '@/onboarding/draft';
import { moveInSchema } from '@/onboarding/schemas';
import { Question, StepScaffold } from '@/onboarding/StepScaffold';
import type { OnboardingDraft } from '@/onboarding/types';

const pad = (n: number) => String(n).padStart(2, '0');
function nextMonths(count: number): string[] {
  const now = new Date();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-01`;
  });
}
const DURATIONS: { v: OnboardingDraft['durationMonths']; label: string }[] = [
  { v: 3, label: '3 months' }, { v: 6, label: '6 months' }, { v: 9, label: '9 months' }, { v: 12, label: '12 months' }, { v: null, label: 'Flexible' },
];

export default function MoveIn() {
  const { draft, set } = useOnboardingDraft();
  const [exact, setExact] = useState(false);
  const months = nextMonths(12);
  return (
    <StepScaffold step="move-in" title="When do you want to move?"
      canContinue={moveInSchema.safeParse({ moveIn: draft.moveIn, durationMonths: draft.durationMonths }).success}>
      <Question label="Month">
        <ChipRow>{months.map((m) => <Chip key={m} label={formatMonth(m)} selected={draft.moveIn === m} onPress={() => set({ moveIn: m })} />)}</ChipRow>
        <Button label={exact ? 'Hide date picker' : 'Pick an exact date'} variant="ghost" onPress={() => setExact(!exact)} />
        {exact ? (
          <DateTimePicker mode="date" value={draft.moveIn ? new Date(`${draft.moveIn}T12:00:00`) : new Date()} minimumDate={new Date()}
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            onChange={(_e, d) => { if (d) set({ moveIn: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }); if (Platform.OS === 'android') setExact(false); }} />
        ) : null}
      </Question>
      <Question label="How long?">
        <ChipRow>{DURATIONS.map((d) => <Chip key={d.label} label={d.label} selected={draft.durationMonths === d.v} onPress={() => set({ durationMonths: d.v })} />)}</ChipRow>
      </Question>
    </StepScaffold>
  );
}
