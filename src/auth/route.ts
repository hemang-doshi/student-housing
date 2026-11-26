export type AppRoute = '/(auth)/sign-in' | '/(onboarding)/country' | '/(tabs)/home';

export function routeFor(state: { session: boolean; onboardingCompleted: boolean | null }): AppRoute {
  if (!state.session) return '/(auth)/sign-in';
  return state.onboardingCompleted ? '/(tabs)/home' : '/(onboarding)/country';
}
