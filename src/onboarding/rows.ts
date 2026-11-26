import type { OnboardingDraft } from './types';

/** Pure mapping from the onboarding draft to the three table rows. */
export function draftToRows(userId: string, d: OnboardingDraft) {
  const bio = d.bio.trim();
  return {
    profile: {
      first_name: d.firstName.trim(),
      dob: d.dob,
      gender: d.gender ?? null,
      photo_url: d.photoPath ?? null,
      university_id: d.universityId || null,
      course: d.course.trim() || null,
      study_year: d.studyYear ?? null,
      graduation_year: d.graduationYear ?? null,
      bio: bio.length ? bio : null,
    },
    preferences: {
      user_id: userId,
      looking_for: d.lookingFor,
      areas: d.areas,
      near_university: d.nearUniversity,
      budget_min: d.budgetMin,
      budget_max: d.budgetMax,
      currency: 'INR',
      move_in: d.moveIn || null,
      duration_months: d.durationMonths,
      accommodation_types: d.accommodationTypes,
      flatmate_gender: d.flatmateGender,
    },
    lifestyle: {
      user_id: userId,
      cleanliness: d.lifestyle.cleanliness ?? null,
      sleep: d.lifestyle.sleep ?? null,
      noise: d.lifestyle.noise ?? null,
      social: d.lifestyle.social ?? null,
      guests: d.lifestyle.guests ?? null,
      smoking: d.lifestyle.smoking ?? null,
      food: d.lifestyle.food ?? null,
      pets: d.lifestyle.pets ?? null,
      study: d.lifestyle.study ?? null,
      personality: d.personality ?? null,
      deal_breakers: d.dealBreakers,
    },
  };
}
