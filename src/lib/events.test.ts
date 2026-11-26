const mockInsert = jest.fn();
jest.mock('./supabase', () => ({
  supabase: {
    auth: { getSession: jest.fn(async () => ({ data: { session: { user: { id: 'u1' } } } })) },
    from: jest.fn(() => ({ insert: mockInsert })),
  },
}));

import { logEvent } from './events';

describe('logEvent', () => {
  beforeEach(() => mockInsert.mockReset());

  it('inserts an event for the signed-in user', async () => {
    mockInsert.mockResolvedValue({ error: null });
    await logEvent('like', 'p2', { score: 91 });
    expect(mockInsert).toHaveBeenCalledWith({ user_id: 'u1', type: 'like', target_id: 'p2', metadata: { score: 91 } });
  });

  it('never throws when the mockInsert fails', async () => {
    mockInsert.mockRejectedValue(new Error('offline'));
    await expect(logEvent('view_property', 'x')).resolves.toBeUndefined();
    mockInsert.mockResolvedValue({ error: { message: 'rls' } });
    await expect(logEvent('save', 'x')).resolves.toBeUndefined();
  });
});
