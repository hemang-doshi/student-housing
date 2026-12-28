import { call } from './api';

const mockInvoke = jest.fn();
const mockRefresh = jest.fn();
const mockSignOut = jest.fn();
jest.mock('./supabase', () => ({
  supabase: {
    functions: { invoke: (...a: unknown[]) => mockInvoke(...a) },
    auth: { refreshSession: () => mockRefresh(), signOut: () => mockSignOut() },
  },
}));

const unauthorized = () => ({ data: null, error: { message: 'Edge Function returned a non-2xx status code', context: new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401 }) } });

beforeEach(() => { mockInvoke.mockReset(); mockRefresh.mockReset(); mockSignOut.mockReset(); });

describe('call', () => {
  it('returns data on success', async () => {
    mockInvoke.mockResolvedValue({ data: { ok: 1 }, error: null });
    await expect(call('fn', {})).resolves.toEqual({ ok: 1 });
  });

  it('on 401, refreshes the session once and retries', async () => {
    mockInvoke.mockResolvedValueOnce(unauthorized()).mockResolvedValueOnce({ data: { ok: 2 }, error: null });
    mockRefresh.mockResolvedValue({ data: { session: {} }, error: null });
    await expect(call('fn', {})).resolves.toEqual({ ok: 2 });
    expect(mockRefresh).toHaveBeenCalledTimes(1);
    expect(mockSignOut).not.toHaveBeenCalled();
  });

  it('if the session is gone (refresh fails), signs out instead of blaming the connection', async () => {
    mockInvoke.mockResolvedValue(unauthorized());
    mockRefresh.mockResolvedValue({ data: { session: null }, error: { message: 'Invalid Refresh Token' } });
    await expect(call('fn', {})).rejects.toThrow(/session expired/i);
    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });
});
