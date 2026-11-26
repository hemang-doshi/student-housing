import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { emptyDraft, type OnboardingDraft } from './types';

export const ONBOARDING_STEPS = [
  'country', 'looking-for', 'basics', 'university', 'location', 'budget', 'move-in', 'accommodation',
  'lifestyle', 'personality', 'about', 'verify',
] as const;
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

type DraftData = { ownerId: string | null; draft: OnboardingDraft; lastStep: OnboardingStep };

/** A draft belongs to the user who started it; anyone else on this device starts fresh. */
export function claimDraft<T extends DraftData>(state: T, userId: string): DraftData {
  if (state.ownerId === userId) return state;
  if (state.ownerId === null) return { ...state, ownerId: userId };
  return { ownerId: userId, lastStep: 'country', draft: emptyDraft };
}

type DraftState = DraftData & {
  claim(userId: string): void;
  set(patch: Partial<OnboardingDraft>): void;
  setLastStep(step: OnboardingStep): void;
  reset(): void;
};

export const useOnboardingDraft = create<DraftState>()(
  persist(
    (set) => ({
      ownerId: null,
      draft: emptyDraft,
      lastStep: 'country',
      claim: (userId) => set((s) => {
        const next = claimDraft(s, userId);
        return next === s ? s : { ownerId: next.ownerId, draft: next.draft, lastStep: next.lastStep };
      }),
      set: (patch) => set((s) => ({ draft: { ...s.draft, ...patch } })),
      setLastStep: (lastStep) => set({ lastStep }),
      reset: () => set({ ownerId: null, draft: emptyDraft, lastStep: 'country' }),
    }),
    {
      name: 'homie-onboarding-draft',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ ownerId: s.ownerId, draft: s.draft, lastStep: s.lastStep }),
      // v1 added ownerId; drafts saved before that have no owner and are discarded.
      version: 1,
      migrate: (persisted, version) => (version < 1 ? { ownerId: null, draft: emptyDraft, lastStep: 'country' } : persisted) as DraftData,
    },
  ),
);

/** Resolves once the persisted draft has been read from storage. */
export function whenDraftHydrated(): Promise<void> {
  if (useOnboardingDraft.persist.hasHydrated()) return Promise.resolve();
  return new Promise((resolve) => {
    const unsub = useOnboardingDraft.persist.onFinishHydration(() => { unsub(); resolve(); });
  });
}

export function nextStep(step: OnboardingStep): OnboardingStep | null {
  const i = ONBOARDING_STEPS.indexOf(step);
  return ONBOARDING_STEPS[i + 1] ?? null;
}
