import type { Session } from '@supabase/supabase-js';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from 'react';

import { supabase } from '@/lib/supabase';
import { useOnboardingDraft, whenDraftHydrated } from '@/onboarding/draft';

import { profileStatusFrom, type ProfileStatus } from './profileStatus';

type SessionState = {
  session: Session | null;
  /** null while unknown (loading, or the read failed) */
  profile: ProfileStatus | null;
  /** true until the stored session has been read */
  loading: boolean;
  /** the profile read failed after retrying */
  profileError: boolean;
  refreshProfile(): Promise<void>;
};

const Ctx = createContext<SessionState | null>(null);
const RETRY_MS = 600;

async function fetchStatus(userId: string, attempts = 2): Promise<ProfileStatus | null> {
  for (let i = 0; i < attempts; i++) {
    const r = await supabase.from('profiles').select('onboarding_completed').eq('id', userId).maybeSingle();
    const status = profileStatusFrom(r);
    if (status) return status;
    if (i < attempts - 1) await new Promise((res) => setTimeout(res, RETRY_MS));
  }
  return null;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<ProfileStatus | null>(null);
  const [profileError, setProfileError] = useState(false);
  const [loading, setLoading] = useState(true);
  const userId = session?.user.id;

  // Per Supabase guidance: the auth callback only stores the session; all queries happen outside it.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const load = useCallback(async (uid: string | undefined) => {
    setProfile(null);
    setProfileError(false);
    if (!uid) return;
    await whenDraftHydrated();
    useOnboardingDraft.getState().claim(uid);
    const status = await fetchStatus(uid);
    if (status) setProfile(status); else setProfileError(true);
  }, []);

  // load() clears the previous user's profile before fetching the new one; that reset is the point of this effect.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(userId); }, [userId, load]);

  const refreshProfile = useCallback(async () => {
    if (!userId) return;
    const status = await fetchStatus(userId);
    if (status) { setProfile(status); setProfileError(false); }
  }, [userId]);

  return <Ctx.Provider value={{ session, profile, loading, profileError, refreshProfile }}>{children}</Ctx.Provider>;
}

export function useSession(): SessionState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSession must be used inside SessionProvider');
  return v;
}
