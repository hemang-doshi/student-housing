import type { AccommodationType, Gender, LifestyleAnswers, Personality, Preferences } from '@matching/types';

export type LookingFor = 'room' | 'apartment' | 'flatmates';

export interface OnboardingDraft {
  lookingFor: LookingFor[];
  firstName: string;
  dob: string;
  gender?: Gender;
  /** Local picked image (not yet uploaded) */
  photoUri?: string;
  /** Storage path in the avatars bucket once uploaded */
  photoPath?: string;
  universityId: string;
  course: string;
  studyYear?: number;
  graduationYear?: number;
  areas: string[];
  nearUniversity: boolean;
  budgetMin: number;
  budgetMax: number;
  moveIn: string;
  durationMonths: Preferences['durationMonths'];
  accommodationTypes: AccommodationType[];
  lifestyle: Partial<Omit<LifestyleAnswers, 'dealBreakers' | 'personality'>>;
  dealBreakers: LifestyleAnswers['dealBreakers'];
  flatmateGender: Preferences['flatmateGender'];
  personality?: Personality;
  bio: string;
}

export const emptyDraft: OnboardingDraft = {
  lookingFor: [], firstName: '', dob: '', universityId: '', course: '', areas: [], nearUniversity: false,
  budgetMin: 10000, budgetMax: 20000, moveIn: '', durationMonths: 12, accommodationTypes: [], lifestyle: {},
  dealBreakers: {}, flatmateGender: 'any', bio: '',
};
