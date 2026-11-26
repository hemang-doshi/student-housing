import { useRouter } from 'expo-router';

import { Field } from '@/components/ui';
import { useOnboardingDraft } from '@/onboarding/draft';
import { goToStep, StepScaffold } from '@/onboarding/StepScaffold';

export default function About() {
  const router = useRouter();
  const { draft, set } = useOnboardingDraft();
  return (
    <StepScaffold step="about" title="About me" subtitle="Optional — a line or two helps people say hi." onSkip={() => goToStep(router, 'verify')}>
      <Field label="Bio" value={draft.bio} onChangeText={(bio) => set({ bio: bio.slice(0, 500) })} multiline
        style={{ height: 120, textAlignVertical: 'top', paddingTop: 12 }} placeholder="I’m pretty social and love cooking…" />
    </StepScaffold>
  );
}
