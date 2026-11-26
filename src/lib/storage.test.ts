const mockUpload = jest.fn(async () => ({ error: null }));
jest.mock('./supabase', () => ({ supabase: { storage: { from: jest.fn(() => ({ upload: mockUpload })) } } }));

import { uploadFile } from './storage';

globalThis.fetch = jest.fn(async () => ({ arrayBuffer: async () => new ArrayBuffer(4) })) as unknown as typeof fetch;

it('uploads without upsert (storage upsert needs SELECT+UPDATE policies we deliberately do not grant)', async () => {
  await uploadFile('id-checks', 'u1/1-id.jpg', 'file:///x.jpg');
  expect(mockUpload).toHaveBeenCalledWith('u1/1-id.jpg', expect.any(ArrayBuffer), { contentType: 'image/jpeg', upsert: false });
});
