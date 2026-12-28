import MultiSlider from '@ptomasroos/react-native-multi-slider';
import { Text, useWindowDimensions, View } from 'react-native';

import { formatINR } from '@/lib/format';
import { useOnboardingDraft } from '@/onboarding/draft';
import { BUDGET_MAX, BUDGET_MIN, BUDGET_STEP } from '@/onboarding/constants';
import { budgetSchema } from '@/onboarding/schemas';
import { StepScaffold } from '@/onboarding/StepScaffold';
import { tokens } from '@/theme/tokens';


export default function Budget() {
  const { draft, set } = useOnboardingDraft();
  const { width } = useWindowDimensions();
  return (
    <StepScaffold step="budget" title="What's your monthly budget?" subtitle="Your share of the rent, per month."
      canContinue={budgetSchema.safeParse({ min: draft.budgetMin, max: draft.budgetMax }).success}>
      <Text style={{ fontSize: 28, fontFamily: tokens.fonts.display, color: tokens.colors.text, textAlign: 'center' }}>
        {formatINR(draft.budgetMin)} – {formatINR(draft.budgetMax)}
      </Text>
      <View style={{ alignItems: 'center', marginTop: tokens.spacing.lg }}>
        <MultiSlider
          values={[draft.budgetMin, draft.budgetMax]}
          min={BUDGET_MIN} max={BUDGET_MAX} step={BUDGET_STEP} sliderLength={width - 72}
          allowOverlap enabledTwo
          selectedStyle={{ backgroundColor: tokens.colors.primary }}
          markerStyle={{ backgroundColor: tokens.colors.primary, height: 26, width: 26 }}
          onValuesChange={([budgetMin, budgetMax]) => set({ budgetMin, budgetMax })}
        />
      </View>
    </StepScaffold>
  );
}
