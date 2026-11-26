import { StubProvider } from './stub.ts';
import type { VerificationProvider } from './provider.ts';

export function getProvider(): VerificationProvider {
  // Swap point for HyperVerge / Onfido / Persona.
  return new StubProvider({ devReturnCodes: Deno.env.get('DEV_RETURN_CODES') === 'true' });
}
export type { VerificationProvider } from './provider.ts';
