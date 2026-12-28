import { useQuery, useQueryClient } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';
import { useCallback, useEffect, useState } from 'react';

import { useSession } from '@/auth/SessionProvider';
import { logEvent } from '@/lib/events';
import { uploadFile } from '@/lib/storage';
import { supabase } from '@/lib/supabase';

import { conversationState, isClosedError, type Message, mergeMessages } from './messages';

export type SendInput = { kind: 'text'; body: string } | { kind: 'image'; localUri: string } | { kind: 'property'; propertyId: string };

export async function sendMessage(conversationId: string, senderId: string, input: SendInput, id = randomUUID()) {
  const row: Omit<Message, 'created_at'> = {
    id, conversation_id: conversationId, sender_id: senderId, kind: input.kind,
    body: input.kind === 'text' ? input.body.trim() : null, image_path: null,
    property_id: input.kind === 'property' ? input.propertyId : null,
  };
  if (input.kind === 'image') row.image_path = await uploadFile('chat-images', `${conversationId}/${id}.jpg`, input.localUri);
  const { error } = await supabase.from('messages').insert(row);
  if (!error) logEvent('message_sent', conversationId, { kind: input.kind });
  return { error, row };
}

export function useMessages(conversationId: string) {
  const { session } = useSession();
  const qc = useQueryClient();
  const me = session?.user.id;
  const key = ['messages', conversationId];
  const [sendFailedClosed, setClosed] = useState(false);

  const q = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase.from('messages').select('*').eq('conversation_id', conversationId).order('created_at').limit(500);
      if (error) throw error;
      return (data ?? []) as Message[];
    },
  });

  // The conversation disappears from RLS once either side blocks: re-check now and then.
  const conv = useQuery({
    queryKey: ['conversation', conversationId],
    refetchInterval: 15_000,
    queryFn: async () => conversationState(await supabase.from('conversations').select('id').eq('id', conversationId).maybeSingle()),
  });
  const isClosed = sendFailedClosed || conv.data === 'closed';

  useEffect(() => {
    const ch = supabase
      .channel(`messages-${conversationId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` },
        (p) => qc.setQueryData<Message[]>(key, (old) => mergeMessages(old ?? [], [p.new as Message])))
      // 'SUBSCRIBED' arrives before the change stream is attached. When it really is, refetch once so a message
      // sent in that gap isn't missed (found by scripts/e2e.ts).
      .on('system', {}, (p: { extension?: string; status?: string }) => {
        if (p.extension === 'postgres_changes' && p.status === 'ok') qc.invalidateQueries({ queryKey: key });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId, qc]);

  const send = useCallback(async (input: SendInput) => {
    if (!me) return;
    if (input.kind === 'text' && !input.body.trim()) return;
    const id = randomUUID();
    const optimistic: Message = {
      id, conversation_id: conversationId, sender_id: me, kind: input.kind, created_at: new Date().toISOString(), pending: true,
      body: input.kind === 'text' ? input.body.trim() : null, image_path: null, property_id: input.kind === 'property' ? input.propertyId : null,
    };
    if (input.kind !== 'image') qc.setQueryData<Message[]>(key, (old) => [...(old ?? []), optimistic]);
    const { error } = await sendMessage(conversationId, me, input, id);
    if (error) {
      qc.setQueryData<Message[]>(key, (old) => (old ?? []).filter((m) => m.id !== id));
      if (isClosedError(error)) setClosed(true);
      else throw error;
    }
    qc.invalidateQueries({ queryKey: ['matches'] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId, me, qc]);

  return { messages: q.data ?? [], loading: q.isLoading, send, isClosed };
}
