import { assert, assertEquals } from 'jsr:@std/assert@1';
import { emailDomainAllowed, StubProvider } from './stub.ts';

const p = new StubProvider({ devReturnCodes: true, identityDelayMs: 0 });

Deno.test('university: domain must be on the allow list (subdomains ok)', async () => {
  assertEquals(await p.verifyUniversity({ userId: 'u1', email: 'a@gmail.com', allowedDomains: ['christuniversity.in'] }),
    { status: 'failed', reason: 'domain_not_allowed' });
  assert(emailDomainAllowed('asha@btech.christuniversity.in', ['christuniversity.in']));
  assert(!emailDomainAllowed('asha@fakechristuniversity.in', ['christuniversity.in']));
});

Deno.test('university: code_sent with a 6-digit dev code in dev mode', async () => {
  const r = await p.verifyUniversity({ userId: 'u1', email: 'asha@christuniversity.in', allowedDomains: ['christuniversity.in'] });
  assertEquals(r.status, 'code_sent');
  assert(r.status === 'code_sent' && /^\d{6}$/.test(r.devCode!));
  const quiet = new StubProvider({ devReturnCodes: false, identityDelayMs: 0 });
  const q = await quiet.verifyUniversity({ userId: 'u1', email: 'asha@christuniversity.in', allowedDomains: ['christuniversity.in'] });
  assert(q.status === 'code_sent' && q.devCode === undefined);
});

Deno.test('identity: stub passes with a stub_ reference', async () => {
  const r = await p.verifyIdentity({ userId: 'u1', idImagePath: 'u1/id.jpg', selfiePath: 'u1/selfie.jpg' });
  assertEquals(r.status, 'passed');
  assert(r.providerRef.startsWith('stub_'));
});

Deno.test('phone: unavailable', async () => {
  assertEquals(await p.verifyPhone({ userId: 'u1', phone: '+919999999999' }), { status: 'unavailable' });
});
