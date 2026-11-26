import { Switch, Text, View } from 'react-native';

import { Chip, ChipRow } from '@/components/ui';
import { useOnboardingDraft } from '@/onboarding/draft';
import { Question, StepScaffold } from '@/onboarding/StepScaffold';
import type { OnboardingDraft } from '@/onboarding/types';
import { tokens } from '@/theme/tokens';

type L = OnboardingDraft['lifestyle'];
type Key = keyof L;
type DealKey = 'smoking' | 'pets' | 'food';

const Q: { key: Key; label: string; options: { v: string | number; label: string }[]; deal?: { key: DealKey; text: string } }[] = [
  { key: 'cleanliness', label: '🧹 How clean do you like your home?', options: [1, 2, 3, 4, 5].map((v) => ({ v, label: v === 1 ? '1 · Don’t mind' : v === 5 ? '5 · Spotless' : String(v) })) },
  { key: 'sleep', label: '🌙 I’m usually…', options: [{ v: 'early', label: 'Early sleeper' }, { v: 'normal', label: 'Normal' }, { v: 'night', label: 'Night owl' }] },
  { key: 'noise', label: '🔊 I prefer a home that’s…', options: [{ v: 'quiet', label: 'Very quiet' }, { v: 'moderate', label: 'Moderate' }, { v: 'social', label: 'Social / lively' }] },
  { key: 'social', label: '🎉 I am…', options: [{ v: 'private', label: 'Private' }, { v: 'balanced', label: 'Balanced' }, { v: 'very_social', label: 'Very social' }] },
  { key: 'guests', label: '👥 Guests at home', options: [{ v: 'never', label: 'Never' }, { v: 'sometimes', label: 'Sometimes' }, { v: 'often', label: 'Often' }] },
  { key: 'smoking', label: '🚬 Smoking', options: [{ v: 'non', label: 'Non-smoker' }, { v: 'occasional', label: 'Occasional' }, { v: 'smoker', label: 'Smoker' }],
    deal: { key: 'smoking', text: 'Deal-breaker: I won’t live with smokers' } },
  { key: 'food', label: '🍳 Food', options: [{ v: 'veg', label: 'Vegetarian' }, { v: 'non_veg', label: 'Non-vegetarian' }, { v: 'vegan', label: 'Vegan' }, { v: 'no_pref', label: 'No preference' }],
    deal: { key: 'food', text: 'Deal-breaker: veg-only home' } },
  { key: 'pets', label: '🐶 Pets', options: [{ v: 'love', label: 'Love pets' }, { v: 'okay', label: 'Okay with pets' }, { v: 'no', label: 'No pets' }],
    deal: { key: 'pets', text: 'Deal-breaker: no pet lovers' } },
  { key: 'study', label: '📚 I prefer to study in…', options: [{ v: 'quiet', label: 'Quiet' }, { v: 'normal', label: 'Normal' }, { v: 'dont_mind', label: 'Don’t mind noise' }] },
];
const REQUIRED: Key[] = ['cleanliness', 'sleep', 'noise', 'social', 'guests', 'smoking', 'food', 'pets'];

/** A deal-breaker only makes sense for the answer it protects. */
function dealApplies(key: DealKey, l: L) {
  if (key === 'smoking') return l.smoking === 'non';
  if (key === 'food') return l.food === 'veg' || l.food === 'vegan';
  return l.pets === 'no';
}

export default function Lifestyle() {
  const { draft, set } = useOnboardingDraft();
  const l = draft.lifestyle;
  const answer = (key: Key, v: string | number) => {
    const lifestyle = { ...l, [key]: v } as L;
    const dealBreakers = { ...draft.dealBreakers };
    (['smoking', 'pets', 'food'] as DealKey[]).forEach((k) => { if (!dealApplies(k, lifestyle)) delete dealBreakers[k]; });
    set({ lifestyle, dealBreakers });
  };
  return (
    <StepScaffold step="lifestyle" title="Tell us how you live" subtitle="This is what powers your matches. Be honest — there are no wrong answers."
      canContinue={REQUIRED.every((k) => l[k] !== undefined)}>
      {Q.map((q) => (
        <Question key={q.key} label={q.label}>
          <ChipRow>{q.options.map((o) => <Chip key={String(o.v)} label={o.label} selected={l[q.key] === o.v} onPress={() => answer(q.key, o.v)} />)}</ChipRow>
          {q.deal && dealApplies(q.deal.key, l) ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ color: tokens.colors.muted, flex: 1 }}>{q.deal.text}</Text>
              <Switch value={Boolean(draft.dealBreakers[q.deal.key])}
                onValueChange={(v) => set({ dealBreakers: { ...draft.dealBreakers, [q.deal!.key]: v } })} />
            </View>
          ) : null}
        </Question>
      ))}
      <Question label="🏠 Flatmates">
        <ChipRow>
          <Chip label="Anyone" selected={draft.flatmateGender === 'any'} onPress={() => set({ flatmateGender: 'any' })} />
          <Chip label="Same gender only" selected={draft.flatmateGender === 'same'} onPress={() => set({ flatmateGender: 'same' })} />
        </ChipRow>
      </Question>
    </StepScaffold>
  );
}
