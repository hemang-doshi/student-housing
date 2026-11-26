import { cors, getUserFromRequest, json, serviceClient, sha256 } from '../_shared/auth.ts';
import { getProvider } from '../_shared/verification/index.ts';

const CODE_TTL_MIN = 10;
const MAX_ATTEMPTS = 5;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const auth = await getUserFromRequest(req);
  if (auth instanceof Response) return auth;
  const db = serviceClient();
  const body = await req.json().catch(() => ({}));

  if (body.action === 'send') {
    const email = String(body.email ?? '').trim().toLowerCase();
    const { data: profile } = await db.from('profiles').select('university_id').eq('id', auth.userId).single();
    if (!profile?.university_id) return json({ status: 'failed', reason: 'no_university' }, 400);
    const { data: uni } = await db.from('universities').select('email_domains').eq('id', profile.university_id).single();
    const r = await getProvider().verifyUniversity({ userId: auth.userId, email, allowedDomains: uni?.email_domains ?? [] });
    if (r.status === 'failed') return json(r, 400);
    await db.from('verification_codes').delete().eq('user_id', auth.userId);
    await db.from('verification_codes').insert({
      user_id: auth.userId, email, code_hash: await sha256(`${auth.userId}:${r.code}`),
      expires_at: new Date(Date.now() + CODE_TTL_MIN * 60_000).toISOString(),
    });
    if (!r.devCode) return json({ status: 'email_unavailable' }, 503); // real sending arrives with Resend
    return json({ status: 'code_sent', devCode: r.devCode });
  }

  if (body.action === 'confirm') {
    const { data: row } = await db.from('verification_codes').select('*').eq('user_id', auth.userId)
      .order('created_at', { ascending: false }).limit(1).maybeSingle();
    if (!row || new Date(row.expires_at) < new Date()) return json({ status: 'failed', reason: 'expired' }, 400);
    if (row.attempts >= MAX_ATTEMPTS) return json({ status: 'failed', reason: 'too_many_attempts' }, 429);
    if (row.code_hash !== await sha256(`${auth.userId}:${String(body.code ?? '')}`)) {
      await db.from('verification_codes').update({ attempts: row.attempts + 1 }).eq('id', row.id);
      return json({ status: 'failed', reason: 'wrong_code' }, 400);
    }
    await db.from('verification_codes').delete().eq('user_id', auth.userId);
    await db.from('profiles').update({ university_verified: true }).eq('id', auth.userId);
    await db.from('verifications').insert({ user_id: auth.userId, kind: 'university', status: 'passed', provider: getProvider().name, provider_ref: row.email });
    await db.from('events').insert({ user_id: auth.userId, type: 'verified', target_id: 'university' });
    return json({ status: 'passed' });
  }

  return json({ error: 'unknown action' }, 400);
});
