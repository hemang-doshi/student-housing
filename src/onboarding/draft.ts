import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { emptyDraft, type OnboardingDraft } from './types';

export const ONBOARDING_STEPS = [
  'country', 'looking-for', 'basics', 'university', 'location', 'budget', 'move-in', 'accommodation',
  'lifestyle', 'personality', 'about', 'verify',
] as const;
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

type DraftState = {
  draft: OnboardingDraft;
  lastStep: OnboardingStep;
  set(patch: Partial<OnboardingDraft>): void;
  setLastStep(step: OnboardingStep): void;
  reset(): void;
};

export const useOnboardingDraft = create<DraftState>()(
  persist(
    (set) => ({
      draft: emptyDraft,
      lastStep: 'country',
      set: (patch) => set((s) => ({ draft: { ...s.draft, ...patch } })),
      setLastStep: (lastStep) => set({ lastStep }),
      reset: () => set({ draft: emptyDraft, lastStep: 'country' }),
    }),
    { name: 'homie-onboarding-draft', storage: createJSONStorage(() => AsyncStorage) },
  ),
);

export function nextStep(step: OnboardingStep): OnboardingStep | null {
  const i = ONBOARDING_STEPS.indexOf(step);
  return ONBOARDING_STEPS[i + 1] ?? null;
}
