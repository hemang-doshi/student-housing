import { cors, getUserFromRequest, json, serviceClient } from '../_shared/auth.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const auth = await getUserFromRequest(req);
  if (auth instanceof Response) return auth;
  const db = serviceClient();
  for (const bucket of ['avatars', 'id-checks']) {
    const { data } = await db.storage.from(bucket).list(auth.userId, { limit: 1000 });
    if (data?.length) await db.storage.from(bucket).remove(data.map((o) => `${auth.userId}/${o.name}`));
  }
  // Profile and every row keyed to it cascade from auth.users.
  const { error } = await db.auth.admin.deleteUser(auth.userId);
  if (error) return json({ error: error.message }, 500);
  return json({ deleted: true });
});
