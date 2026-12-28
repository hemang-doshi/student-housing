import { cors, getUserFromRequest, json, serviceClient } from '../_shared/auth.ts';
import type { MatchPeopleRequest } from '../_shared/matching/api.ts';
import { loadContext, loadProperties } from '../_shared/match/load.ts';
import { rankPeopleForViewer } from './handler.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const auth = await getUserFromRequest(req);
  if (auth instanceof Response) return auth;
  const body: MatchPeopleRequest = await req.json().catch(() => ({}));
  const db = serviceClient();
  try {
    const ctx = await loadContext(db, auth.userId);
    const property = body.propertyId ? (await loadProperties(db, [body.propertyId]))[0] : undefined;
    const people = body.personId ? ctx.people.filter((p) => p.id === body.personId) : ctx.people;
    const res = rankPeopleForViewer(ctx.viewer, people, {
      ...ctx, property, includeSwiped: Boolean(body.personId), includePassed: Boolean(body.includePassed), minScore: body.personId ? 0 : undefined,
    });
    await db.from('events').insert({
      user_id: auth.userId, type: 'match_results_served', target_id: body.propertyId ?? body.personId ?? null,
      metadata: { kind: 'people', algorithm: 'people-v1', ids: res.results.map((r) => r.person.id), scores: res.results.map((r) => r.match.overall) },
    });
    return json(res);
  } catch (e) {
    console.error(e);
    return json({ error: 'match_failed' }, 500);
  }
});
