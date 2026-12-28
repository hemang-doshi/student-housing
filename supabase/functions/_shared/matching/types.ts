export type Sleep = 'early' | 'normal' | 'night';
export type Noise = 'quiet' | 'moderate' | 'social';
export type Social = 'private' | 'balanced' | 'very_social';
export type Guests = 'never' | 'sometimes' | 'often';
export type Smoking = 'non' | 'occasional' | 'smoker';
export type Food = 'veg' | 'non_veg' | 'vegan' | 'no_pref';
export type Pets = 'love' | 'okay' | 'no';
export type Study = 'quiet' | 'normal' | 'dont_mind';
export type Personality = 'quiet_space' | 'hang_out' | 'balance';
export type AccommodationType = 'private_room' | 'shared_room' | 'studio' | '1bhk' | '2bhk' | '3bhk' | '4bhk_plus' | 'pg';
export type Gender = 'male' | 'female' | 'non_binary' | 'prefer_not';

export interface LifestyleAnswers {
  cleanliness: 1 | 2 | 3 | 4 | 5;
  sleep: Sleep;
  noise: Noise;
  social: Social;
  guests: Guests;
  smoking: Smoking;
  food: Food;
  pets: Pets;
  study: Study;
  personality: Personality;
  dealBreakers: { smoking?: boolean; pets?: boolean; food?: boolean };
}

export interface Preferences {
  budgetMin: number;
  budgetMax: number;
  areas: string[];
  /** ISO YYYY-MM-DD */
  moveIn: string;
  /** null = Flexible */
  durationMonths: 3 | 6 | 9 | 12 | null;
  accommodationTypes: AccommodationType[];
  flatmateGender: 'any' | 'same';
}

/** Answers may be missing (half-finished onboarding): every field is optional to the scorer. */
export interface MatchProfile {
  id: string;
  gender: Gender;
  prefs: Partial<Preferences>;
  lifestyle: Partial<LifestyleAnswers>;
}

export type PeopleCategory =
  | 'budget' | 'location' | 'moveIn' | 'lease' | 'cleanliness' | 'sleep' | 'noise' | 'social' | 'guests'
  | 'smoking' | 'pets' | 'food' | 'personality';
export type HardFilterReason = 'budget' | 'moveIn' | 'location' | 'gender' | 'smoking' | 'pets' | 'food';

export interface CategoryScore<C extends string = string> {
  category: C;
  score: number;
  weight: number;
  known: boolean;
}

export type CompatiblePeopleMatch = {
  compatible: true;
  overall: number;
  categories: CategoryScore<PeopleCategory>[];
  reasons: string[];
  warnings: string[];
  summary: string;
  algorithmVersion: 'people-v1';
};
export type PeopleMatch = CompatiblePeopleMatch | { compatible: false; blockedBy: HardFilterReason };

export interface MatchProperty {
  id: string;
  listingKind: 'whole' | 'room' | 'pg_bed';
  propertyType: AccommodationType;
  areaId: string;
  rent: number;
  bedrooms: number;
  /** ISO YYYY-MM-DD */
  availableFrom: string;
  houseRules: { smoking: boolean; pets: boolean; guests: boolean };
  /** Women-only / men-only PGs and hostels. Missing = open to all. */
  genderPolicy?: 'any' | 'women' | 'men';
}

export type HomeCategory = 'budget' | 'location' | 'moveIn' | 'roomType' | 'houseRules';
export type CompatibleHomeMatch = {
  compatible: true;
  overall: number;
  perPersonRent: number;
  categories: CategoryScore<HomeCategory>[];
  reasons: string[];
  warnings: string[];
  algorithmVersion: 'homes-v1';
};
export type HomeMatch = CompatibleHomeMatch | { compatible: false; blockedBy: 'budget' | 'location' | 'moveIn' | 'gender' };
