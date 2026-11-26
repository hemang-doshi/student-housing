import type { HomeFilters, MatchHomesResponse } from '../_shared/matching/api.ts';
import { perPersonRent, scorePair, scoreProperty } from '../_shared/matching/index.ts';
import type { CompatibleHomeMatch } from '../_shared/matching/types.ts';
import { toPublicProperty } from '../_shared/match/public.ts';
import { type PersonRow, type PropertyRow, toMatchProfile, toMatchProperty } from '../_shared/match/rows.ts';
import { PROPERTY_FIT_MIN, visiblePeople } from '../match-people/handler.ts';

export interface HomesContext {
  neighbors: Record<string, string[]>;
  blocked: Set<string>;
  demoMode: boolean;
  filters?: HomeFilters;
}

export function rankHomesForViewer(viewerRow: PersonRow, properties: PropertyRow[], people: PersonRow[], ctx: HomesContext): MatchHomesResponse {
  const viewer = toMatchProfile(viewerRow);
  const f = ctx.filters ?? {};
  // People the viewer could live with — computed once, reused for every home's "N compatible people" count.
  const compatible = visiblePeople(viewerRow.id, people, ctx)
    .map(toMatchProfile)
    .filter((p) => scorePair(viewer, p).compatible);

  const results: MatchHomesResponse['results'] = [];
  for (const row of properties) {
    if (!ctx.demoMode && row.is_demo) continue;
    if (f.areaIds?.length && !f.areaIds.includes(row.area_id)) continue;
    if (f.types?.length && !f.types.includes(row.property_type)) continue;
    const prop = toMatchProperty(row);
    if (f.maxRent !== undefined && perPersonRent(prop) > f.maxRent) continue;
    const match = scoreProperty(viewer, prop, ctx.neighbors);
    if (!match.compatible) continue;
    const lookingCount = compatible.filter((p) => {
      const fit = scoreProperty(p, prop, ctx.neighbors);
      return fit.compatible && fit.overall >= PROPERTY_FIT_MIN;
    }).length;
    results.push({ property: toPublicProperty(row), match: match as CompatibleHomeMatch, lookingCount });
  }
  results.sort((a, b) => b.match.overall - a.match.overall || a.property.id.localeCompare(b.property.id));
  return { results };
}
