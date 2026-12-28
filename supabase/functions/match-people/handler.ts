import type { MatchPeopleResponse } from '../_shared/matching/api.ts';
import { rankPeople, scoreProperty } from '../_shared/matching/index.ts';
import type { MatchProfile } from '../_shared/matching/types.ts';
import { toPublicPerson } from '../_shared/match/public.ts';
import { type PersonRow, type PropertyRow, toMatchProfile, toMatchProperty } from '../_shared/match/rows.ts';

export const PROPERTY_FIT_MIN = 60;

export interface PeopleContext {
  swiped: Set<string>;
  /** The subset of `swiped` that were passes. */
  passed?: Set<string>;
  /** Show people the viewer passed on again (likes stay hidden). */
  includePassed?: boolean;
  blocked: Set<string>;
  demoMode: boolean;
  neighbors: Record<string, string[]>;
  property?: PropertyRow;
  /** Include people already swiped (used by the profile page for a single person). */
  includeSwiped?: boolean;
  minScore?: number;
  limit?: number;
}

/** People visible to the viewer at all: completed, not blocked, demo only in demo mode. */
export function visiblePeople(viewerId: string, rows: PersonRow[], ctx: { blocked: Set<string>; demoMode: boolean }): PersonRow[] {
  return rows.filter((r) => r.id !== viewerId && r.onboarding_completed && !ctx.blocked.has(r.id) && (ctx.demoMode || !r.is_demo));
}

export function rankPeopleForViewer(viewerRow: PersonRow, rows: PersonRow[], ctx: PeopleContext): MatchPeopleResponse {
  const viewer = toMatchProfile(viewerRow);
  const byId = new Map<string, { row: PersonRow; profile: MatchProfile }>();
  for (const r of visiblePeople(viewerRow.id, rows, ctx)) {
    const revisit = ctx.includePassed && ctx.passed?.has(r.id);
    if (!ctx.includeSwiped && !revisit && ctx.swiped.has(r.id)) continue;
    const profile = toMatchProfile(r);
    if (ctx.property) {
      const fit = scoreProperty(profile, toMatchProperty(ctx.property), ctx.neighbors);
      if (!fit.compatible || fit.overall < PROPERTY_FIT_MIN) continue;
    }
    byId.set(r.id, { row: r, profile });
  }
  const ranked = rankPeople(viewer, [...byId.values()].map((x) => x.profile), { minScore: ctx.minScore, limit: ctx.limit });
  const results = ranked.map(({ id, match }) => {
    const { row, profile } = byId.get(id)!;
    return { person: toPublicPerson(row, profile.lifestyle), match };
  });
  return { results, count: results.length };
}
