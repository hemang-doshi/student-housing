import type { LifestyleAnswers, MatchProfile, MatchProperty, Preferences } from './types.ts';

type ProfileOpts = Partial<Omit<LifestyleAnswers, 'dealBreakers'>> & {
  id?: string;
  gender?: MatchProfile['gender'];
  budget?: [number, number];
  areas?: string[];
  moveIn?: string;
  duration?: Preferences['durationMonths'];
  types?: Preferences['accommodationTypes'];
  flatmateGender?: Preferences['flatmateGender'];
  dealBreakers?: LifestyleAnswers['dealBreakers'];
};

let n = 0;
export function profile(o: ProfileOpts = {}): MatchProfile {
  const { id, gender, budget, areas, moveIn, duration, types, flatmateGender, dealBreakers, ...life } = o;
  return {
    id: id ?? `u${++n}`,
    gender: gender ?? 'female',
    prefs: {
      budgetMin: (budget ?? [15000, 20000])[0],
      budgetMax: (budget ?? [15000, 20000])[1],
      areas: areas ?? ['koramangala'],
      moveIn: moveIn ?? '2026-07-01',
      durationMonths: duration === undefined ? 12 : duration,
      accommodationTypes: types ?? ['private_room'],
      flatmateGender: flatmateGender ?? 'any',
    },
    lifestyle: {
      cleanliness: 3, sleep: 'normal', noise: 'moderate', social: 'balanced', guests: 'sometimes',
      smoking: 'non', food: 'no_pref', pets: 'okay', study: 'normal', personality: 'balance',
      dealBreakers: dealBreakers ?? {},
      ...life,
    },
  };
}

export function withDealBreaker(p: MatchProfile, key: keyof LifestyleAnswers['dealBreakers']): MatchProfile {
  return { ...p, lifestyle: { ...p.lifestyle, dealBreakers: { ...p.lifestyle.dealBreakers, [key]: true } } };
}

export const sarah = profile({
  id: 'sarah', budget: [15000, 20000], areas: ['koramangala', 'hsr'], moveIn: '2026-07-01',
  cleanliness: 5, sleep: 'night', social: 'very_social', smoking: 'non', pets: 'love',
});
export const arjun = profile({
  id: 'arjun', gender: 'male', budget: [16000, 20000], areas: ['koramangala'], moveIn: '2026-07-10',
  cleanliness: 4, sleep: 'night', social: 'very_social', smoking: 'non', pets: 'okay',
});

export const flat: MatchProperty = {
  id: 'p1', listingKind: 'whole', propertyType: '3bhk', areaId: 'koramangala', rent: 45000, bedrooms: 3,
  availableFrom: '2026-07-01', houseRules: { smoking: false, pets: true, guests: true },
};
export const flatIn = (areaId: string): MatchProperty => ({ ...flat, areaId });
