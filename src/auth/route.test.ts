import { routeFor } from './route';

describe('routeFor', () => {
  it('sends signed-out users to sign-in', () => {
    expect(routeFor({ session: false, onboardingCompleted: null })).toBe('/(auth)/sign-in');
  });
  it('sends unfinished profiles to onboarding', () => {
    expect(routeFor({ session: true, onboardingCompleted: false })).toBe('/(onboarding)/country');
    expect(routeFor({ session: true, onboardingCompleted: null })).toBe('/(onboarding)/country');
  });
  it('sends finished profiles home', () => {
    expect(routeFor({ session: true, onboardingCompleted: true })).toBe('/(tabs)/home');
  });
});
