import { draftToRows } from './rows';
import type { OnboardingDraft } from './types';

const fullDraft: OnboardingDraft = {
  lookingFor: ['room', 'flatmates'],
  firstName: 'Asha', dob: '2004-03-01', gender: 'female', photoPath: 'u1/avatar.jpg',
  universityId: 'christ', course: 'BCom', studyYear: 2, graduationYear: 2028,
  areas: ['koramangala', 'hsr'], nearUniversity: true,
  budgetMin: 12000, budgetMax: 18000,
  moveIn: '2026-07-01', durationMonths: 12,
  accommodationTypes: ['private_room', 'pg'],
  lifestyle: { cleanliness: 4, sleep: 'night', noise: 'moderate', social: 'balanced', guests: 'sometimes', smoking: 'non',
    food: 'veg', pets: 'okay', study: 'quiet' },
  dealBreakers: { smoking: true },
  flatmateGender: 'same',
  personality: 'balance',
  bio: 'I love cooking',
};

describe('draftToRows', () => {
  const rows = draftToRows('u1', fullDraft);
  it('maps preferences with INR', () => {
    expect(rows.preferences).toMatchObject({ user_id: 'u1', currency: 'INR', budget_min: 12000, budget_max: 18000,
      areas: ['koramangala', 'hsr'], move_in: '2026-07-01', duration_months: 12, flatmate_gender: 'same',
      looking_for: ['room', 'flatmates'], accommodation_types: ['private_room', 'pg'], near_university: true });
  });
  it('maps lifestyle with deal-breakers and personality', () => {
    expect(rows.lifestyle).toMatchObject({ user_id: 'u1', cleanliness: 4, sleep: 'night', food: 'veg', personality: 'balance' });
    expect(rows.lifestyle.deal_breakers).toEqual({ smoking: true });
  });
  it('never sets onboarding_completed in the profile row', () => {
    expect(rows.profile).toMatchObject({ first_name: 'Asha', dob: '2004-03-01', university_id: 'christ', photo_url: 'u1/avatar.jpg' });
    expect(rows.profile).not.toHaveProperty('onboarding_completed');
  });
  it('trims an empty bio to null', () => {
    expect(draftToRows('u1', { ...fullDraft, bio: '   ' }).profile.bio).toBeNull();
  });
});
