import { useQuery } from '@tanstack/react-query';

import { useSession } from '@/auth/SessionProvider';
import { supabase } from '@/lib/supabase';

export interface ConversationSummary {
  conversationId: string;
  matchId: string;
  other: { id: string; firstName: string; photoUrl: string | null };
  last?: { kind: string; body: string | null; created_at: string; mine: boolean };
}

export function useConversations() {
  const { session } = useSession();
  const me = session?.user.id;
  return useQuery({
    queryKey: ['matches', me],
    enabled: Boolean(me),
    queryFn: async (): Promise<ConversationSummary[]> => {
      const m = await supabase.from('matches').select('id, user_a, user_b, created_at, conversations(id)').order('created_at', { ascending: false });
      if (m.error) throw m.error;
      const rows = (m.data ?? []).map((r) => {
        const c = Array.isArray(r.conversations) ? r.conversations[0] : r.conversations;
        return { matchId: r.id as string, conversationId: (c as { id: string } | null)?.id, otherId: (r.user_a === me ? r.user_b : r.user_a) as string, at: r.created_at as string };
      }).filter((r) => r.conversationId);
      if (!rows.length) return [];
      const [people, msgs] = await Promise.all([
        supabase.from('public_profiles').select('id, first_name, photo_url').in('id', rows.map((r) => r.otherId)),
        supabase.from('messages').select('conversation_id, kind, body, created_at, sender_id')
          .in('conversation_id', rows.map((r) => r.conversationId!)).order('created_at', { ascending: false }).limit(300),
      ]);
      const pmap = new Map((people.data ?? []).map((p) => [p.id, p]));
      const last = new Map<string, NonNullable<ConversationSummary['last']>>();
      for (const x of msgs.data ?? []) if (!last.has(x.conversation_id)) last.set(x.conversation_id, { kind: x.kind, body: x.body, created_at: x.created_at, mine: x.sender_id === me });
      return rows
        .filter((r) => pmap.has(r.otherId)) // blocked people vanish from public_profiles
        .map((r) => ({
          conversationId: r.conversationId!, matchId: r.matchId,
          other: { id: r.otherId, firstName: pmap.get(r.otherId)!.first_name ?? '', photoUrl: pmap.get(r.otherId)!.photo_url },
          last: last.get(r.conversationId!),
        }))
        .sort((a, b) => (b.last?.created_at ?? '').localeCompare(a.last?.created_at ?? ''));
    },
  });
}

export const previewText = (l?: ConversationSummary['last']) =>
  !l ? 'Say hi 👋' : `${l.mine ? 'You: ' : ''}${l.kind === 'text' ? l.body : l.kind === 'image' ? '📷 Photo' : '🏠 Shared a home'}`;
