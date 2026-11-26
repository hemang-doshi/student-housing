import { cors, getUserFromRequest, json, serviceClient } from '../_shared/auth.ts';
import type { MatchHomesRequest } from '../_shared/matching/api.ts';
import { loadContext, loadProperties } from '../_shared/match/load.ts';
import { rankHomesForViewer } from './handler.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const auth = await getUserFromRequest(req);
  if (auth instanceof Response) return auth;
  const body: MatchHomesRequest = await req.json().catch(() => ({}));
  const db = serviceClient();
  try {
    const ctx = await loadContext(db, auth.userId);
    const properties = await loadProperties(db, body.propertyId ? [body.propertyId] : undefined);
    const res = rankHomesForViewer(ctx.viewer, properties, ctx.people, {
      ...ctx, filters: { areaIds: body.areaIds, maxRent: body.maxRent, types: body.types },
    });
    await db.from('events').insert({
      user_id: auth.userId, type: 'match_results_served', target_id: body.propertyId ?? null,
      metadata: { kind: 'homes', algorithm: 'homes-v1', ids: res.results.map((r) => r.property.id), scores: res.results.map((r) => r.match.overall) },
    });
    return json(res);
  } catch (e) {
    console.error(e);
    return json({ error: 'match_failed' }, 500);
  }
});
