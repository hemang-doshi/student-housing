import type {
  MatchHomesRequest, MatchHomesResponse, MatchPeopleRequest, MatchPeopleResponse,
} from '@matching/api';

import { supabase } from './supabase';

async function call<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    // FunctionsHttpError carries the JSON body in context
    const ctx = (error as { context?: Response }).context;
    const detail = ctx && typeof ctx.json === 'function' ? await ctx.json().catch(() => null) : null;
    throw Object.assign(new Error(detail?.reason ?? detail?.error ?? error.message), { detail });
  }
  return data as T;
}

export const api = {
  sendUniversityCode: (email: string) => call<{ status: 'code_sent'; devCode?: string }>('verify-university', { action: 'send', email }),
  confirmUniversityCode: (code: string) => call<{ status: 'passed' }>('verify-university', { action: 'confirm', code }),
  verifyIdentity: (idImagePath: string, selfiePath: string) =>
    call<{ status: 'passed' | 'failed' | 'manual_review' }>('verify-identity', { idImagePath, selfiePath }),
  call,
};

export const matchApi = {
  people: (req: MatchPeopleRequest = {}) => call<MatchPeopleResponse>('match-people', { ...req }),
  homes: (req: MatchHomesRequest = {}) => call<MatchHomesResponse>('match-homes', { ...req }),
};
