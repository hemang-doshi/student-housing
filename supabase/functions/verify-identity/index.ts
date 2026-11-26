import { cors, getUserFromRequest, json, serviceClient } from '../_shared/auth.ts';
import { getProvider } from '../_shared/verification/index.ts';
import { deletablePaths, ownedPaths } from './paths.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const auth = await getUserFromRequest(req);
  if (auth instanceof Response) return auth;
  const body = await req.json().catch(() => ({}));
  const db = serviceClient();
  try {
    const paths = ownedPaths(auth.userId, body.idImagePath, body.selfiePath);
    if (!paths) return json({ error: 'bad paths' }, 400);
    const provider = getProvider();
    const r = await provider.verifyIdentity({ userId: auth.userId, idImagePath: paths[0], selfiePath: paths[1] });
    await db.from('verifications').insert({ user_id: auth.userId, kind: 'identity', status: r.status, provider: provider.name, provider_ref: r.providerRef });
    if (r.status === 'passed') {
      await db.from('profiles').update({ identity_verified: true }).eq('id', auth.userId);
      await db.from('events').insert({ user_id: auth.userId, type: 'verified', target_id: 'identity' });
    }
    return json({ status: r.status });
  } finally {
    // ID images never outlive the request, even a rejected one (only the caller's own paths).
    const doomed = deletablePaths(auth.userId, body.idImagePath, body.selfiePath);
    if (doomed.length) await db.storage.from('id-checks').remove(doomed);
  }
});
