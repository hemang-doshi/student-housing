import { conversationState, isClosedError, mergeMessages, type Message } from './messages';

const msg = (id: string, t: string, extra: Partial<Message> = {}): Message =>
  ({ id, conversation_id: 'c1', sender_id: 'u1', kind: 'text', body: id, image_path: null, property_id: null, created_at: t, ...extra });

describe('mergeMessages', () => {
  it('keeps one copy when a realtime echo arrives for an optimistic message', () => {
    const optimistic = msg('m1', '2026-11-26T10:00:00Z', { pending: true });
    const merged = mergeMessages([optimistic], [msg('m1', '2026-11-26T10:00:01Z')]);
    expect(merged).toHaveLength(1);
    expect(merged[0].pending).toBeUndefined();
  });
  it('orders by created_at', () => {
    const merged = mergeMessages([msg('b', '2026-11-26T10:00:02Z')], [msg('a', '2026-11-26T10:00:01Z')]);
    expect(merged.map((m) => m.id)).toEqual(['a', 'b']);
  });
});

describe('isClosedError', () => {
  it('treats an RLS refusal as a closed conversation', () => {
    expect(isClosedError({ code: '42501', message: 'new row violates row-level security policy' })).toBe(true);
    expect(isClosedError({ code: 'PGRST301', message: 'jwt expired' })).toBe(false);
    expect(isClosedError(null)).toBe(false);
  });
});

describe('conversationState', () => {
  it('only a successful empty read means closed; errors are unknown', () => {
    expect(conversationState({ data: { id: 'c1' }, error: null })).toBe('open');
    expect(conversationState({ data: null, error: null })).toBe('closed');
    expect(conversationState({ data: null, error: { message: 'Network request failed' } })).toBe('unknown');
  });
});
