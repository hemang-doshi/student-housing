import type { LifestyleAnswers } from './types.ts';

/** Short display chips for a lifestyle; shared by the functions and the app. */
export function lifestyleChips(l: Partial<LifestyleAnswers>): string[] {
  const chips: string[] = [];
  if (l.cleanliness) chips.push(l.cleanliness >= 4 ? '🧹 Very clean' : l.cleanliness === 3 ? '🧹 Tidy' : '🧹 Relaxed');
  if (l.sleep === 'night') chips.push('🌙 Night owl');
  if (l.sleep === 'early') chips.push('🌅 Early sleeper');
  if (l.social === 'very_social') chips.push('🎉 Social');
  if (l.social === 'private') chips.push('🤫 Private');
  if (l.social === 'balanced') chips.push('⚖️ Balanced');
  if (l.smoking === 'non') chips.push('🚭 Non-smoker');
  if (l.smoking === 'smoker' || l.smoking === 'occasional') chips.push('🚬 Smokes');
  if (l.pets === 'love') chips.push('🐶 Loves pets');
  if (l.food === 'veg') chips.push('🥗 Vegetarian');
  if (l.food === 'vegan') chips.push('🌱 Vegan');
  return chips;
}
