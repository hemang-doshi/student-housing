export type ProfileStatus = { onboardingCompleted: boolean };

/**
 * A missing row (RLS hid it because the request went out before the session was attached)
 * or an error means "unknown" — never "not onboarded".
 */
export function profileStatusFrom(r: { data: { onboarding_completed: boolean } | null; error: unknown }): ProfileStatus | null {
  if (r.error || !r.data) return null;
  return { onboardingCompleted: Boolean(r.data.onboarding_completed) };
}
