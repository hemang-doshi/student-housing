/** One switch point for verification. Today: StubProvider. Later: HyperVerge / Onfido / Persona. */
export type UniversityResult =
  | { status: 'code_sent'; /** server-side only, never returned to clients */ code: string; devCode?: string }
  | { status: 'failed'; reason: 'domain_not_allowed' };

export interface VerificationProvider {
  readonly name: string;
  verifyUniversity(input: { userId: string; email: string; allowedDomains: string[] }): Promise<UniversityResult>;
  verifyIdentity(input: { userId: string; idImagePath: string; selfiePath: string }): Promise<{ status: 'passed' | 'failed' | 'manual_review'; providerRef: string }>;
  verifyPhone(input: { userId: string; phone: string }): Promise<{ status: 'unavailable' }>;
}
