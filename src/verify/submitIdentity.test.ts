import { submitIdentity } from './submitIdentity';

const deps = () => ({
  upload: jest.fn(async (_b: string, path: string) => path),
  remove: jest.fn(async () => {}),
  verify: jest.fn(async () => ({ status: 'passed' as const })),
});

describe('submitIdentity', () => {
  it('uploads both photos and calls the check (the function deletes them)', async () => {
    const d = deps();
    await expect(submitIdentity('u1', 'id.jpg', 'me.jpg', d, 7)).resolves.toEqual({ status: 'passed' });
    expect(d.verify).toHaveBeenCalledWith('u1/7-id.jpg', 'u1/7-selfie.jpg');
    expect(d.remove).not.toHaveBeenCalled();
  });
  it('removes the ID photo when the selfie upload fails', async () => {
    const d = deps();
    d.upload.mockImplementationOnce(async (_b, p) => p).mockRejectedValueOnce(new Error('offline'));
    await expect(submitIdentity('u1', 'id.jpg', 'me.jpg', d, 7)).rejects.toThrow('offline');
    expect(d.remove).toHaveBeenCalledWith(['u1/7-id.jpg']);
  });
  it('removes both photos when the check call fails', async () => {
    const d = deps();
    d.verify.mockRejectedValueOnce(new Error('500'));
    await expect(submitIdentity('u1', 'id.jpg', 'me.jpg', d, 7)).rejects.toThrow('500');
    expect(d.remove).toHaveBeenCalledWith(['u1/7-id.jpg', 'u1/7-selfie.jpg']);
  });
});
