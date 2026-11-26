import { profileStatusFrom } from './profileStatus';

describe('profileStatusFrom', () => {
  it('reads onboarding status from a visible row', () => {
    expect(profileStatusFrom({ data: { onboarding_completed: true }, error: null })).toEqual({ onboardingCompleted: true });
    expect(profileStatusFrom({ data: { onboarding_completed: false }, error: null })).toEqual({ onboardingCompleted: false });
  });
  it('treats a missing row or an error as unknown, never as "not onboarded"', () => {
    expect(profileStatusFrom({ data: null, error: null })).toBeNull();
    expect(profileStatusFrom({ data: null, error: { message: 'JWT expired' } })).toBeNull();
  });
});
