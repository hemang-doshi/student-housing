export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  kind: 'text' | 'image' | 'property';
  body: string | null;
  image_path: string | null;
  property_id: string | null;
  created_at: string;
  /** set while an optimistic message is in flight */
  pending?: boolean;
}

/** Union by id (server copy wins over optimistic), sorted oldest → newest. */
export function mergeMessages(existing: Message[], incoming: Message[]): Message[] {
  const byId = new Map(existing.map((m) => [m.id, m]));
  for (const m of incoming) byId.set(m.id, { ...m, pending: undefined });
  return [...byId.values()].sort((a, b) => a.created_at.localeCompare(b.created_at));
}

/** RLS refusal on insert = this conversation is closed to you (blocked or unmatched). */
export function isClosedError(e: { code?: string; message?: string } | null | undefined): boolean {
  if (!e) return false;
  return e.code === '42501' || /row-level security/i.test(e.message ?? '');
}

/** RLS hides a conversation once either side blocks; a failed read (offline, 5xx) says nothing. */
export function conversationState(r: { data: unknown; error: unknown }): 'open' | 'closed' | 'unknown' {
  if (r.error) return 'unknown';
  return r.data ? 'open' : 'closed';
}
