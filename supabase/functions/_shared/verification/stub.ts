import type { UniversityResult, VerificationProvider } from './provider.ts';

export function emailDomainAllowed(email: string, allowed: string[]): boolean {
  const domain = email.trim().toLowerCase().split('@')[1] ?? '';
  return allowed.some((d) => domain === d.toLowerCase() || domain.endsWith(`.${d.toLowerCase()}`));
}

export function sixDigitCode(): string {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000;
  return String(n).padStart(6, '0');
}

/**
 * Free stand-in until a paid provider is wired in.
 * - University: checks the domain and creates a code. No email is sent (no domain yet);
 *   with devReturnCodes the code is handed back so the app can show it in a dev banner.
 * - Identity: auto-approves after a short delay.
 */
export class StubProvider implements VerificationProvider {
  readonly name = 'stub';
  constructor(private opts: { devReturnCodes: boolean; identityDelayMs?: number }) {}

  verifyUniversity({ email, allowedDomains }: { userId: string; email: string; allowedDomains: string[] }): Promise<UniversityResult> {
    if (!emailDomainAllowed(email, allowedDomains)) return Promise.resolve({ status: 'failed', reason: 'domain_not_allowed' });
    const code = sixDigitCode();
    return Promise.resolve({ status: 'code_sent', code, ...(this.opts.devReturnCodes ? { devCode: code } : {}) });
  }

  async verifyIdentity(_input: { userId: string; idImagePath: string; selfiePath: string }) {
    await new Promise((r) => setTimeout(r, this.opts.identityDelayMs ?? 2000));
    return { status: 'passed' as const, providerRef: `stub_${crypto.randomUUID()}` };
  }

  verifyPhone(_input: { userId: string; phone: string }) {
    return Promise.resolve({ status: 'unavailable' as const });
  }
}
