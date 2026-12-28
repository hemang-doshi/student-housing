import type {
  MatchHomesRequest, MatchHomesResponse, MatchPeopleRequest, MatchPeopleResponse,
} from '@matching/api';

import { supabase } from './supabase';

type InvokeResult = { data: unknown; error: { message: string; context?: Response } | null };
const invoke = (name: string, body: Record<string, unknown>) => supabase.functions.invoke(name, { body }) as Promise<InvokeResult>;
const status = (r: InvokeResult) => r.error?.context?.status;

/**
 * Calls an Edge Function. A 401 means the session was revoked or expired server-side (e.g. password changed elsewhere):
 * refresh once and retry; if the session can't be refreshed, sign out so the user lands on sign-in instead of
 * seeing a misleading "check your connection".
 */
export async function call<T>(name: string, body: Record<string, unknown>): Promise<T> {
  let r = await invoke(name, body);
  if (r.error && status(r) === 401) {
    const refreshed = await supabase.auth.refreshSession();
    if (refreshed.error || !refreshed.data.session) {
      await supabase.auth.signOut();
      throw Object.assign(new Error('Your session expired. Please sign in again.'), { detail: { error: 'session_expired' } });
    }
    r = await invoke(name, body);
  }
  if (r.error) {
    // FunctionsHttpError carries the JSON body in context
    const ctx = r.error.context;
    const detail = ctx && typeof ctx.json === 'function' ? await ctx.json().catch(() => null) : null;
    throw Object.assign(new Error(detail?.reason ?? detail?.error ?? r.error.message), { detail });
  }
  return r.data as T;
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
