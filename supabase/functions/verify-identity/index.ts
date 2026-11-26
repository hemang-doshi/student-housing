import { cors, getUserFromRequest, json, serviceClient } from '../_shared/auth.ts';
import { getProvider } from '../_shared/verification/index.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const auth = await getUserFromRequest(req);
  if (auth instanceof Response) return auth;
  const { idImagePath, selfiePath } = await req.json().catch(() => ({}));
  const prefix = `${auth.userId}/`;
  if (typeof idImagePath !== 'string' || typeof selfiePath !== 'string' || !idImagePath.startsWith(prefix) || !selfiePath.startsWith(prefix)) {
    return json({ error: 'bad paths' }, 400);
  }
  const db = serviceClient();
  const provider = getProvider();
  try {
    const r = await provider.verifyIdentity({ userId: auth.userId, idImagePath, selfiePath });
    await db.from('verifications').insert({ user_id: auth.userId, kind: 'identity', status: r.status, provider: provider.name, provider_ref: r.providerRef });
    if (r.status === 'passed') {
      await db.from('profiles').update({ identity_verified: true }).eq('id', auth.userId);
      await db.from('events').insert({ user_id: auth.userId, type: 'verified', target_id: 'identity' });
    }
    return json({ status: r.status });
  } finally {
    // ID images never outlive the check.
    await db.storage.from('id-checks').remove([idImagePath, selfiePath]);
  }
});
