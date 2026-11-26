import { claimDraft } from './draft';
import { emptyDraft } from './types';

describe('claimDraft', () => {
  const mine = { ownerId: 'u1', lastStep: 'basics' as const, draft: { ...emptyDraft, firstName: 'Asha' } };
  it('keeps the draft for the user who started it', () => {
    expect(claimDraft(mine, 'u1')).toBe(mine);
  });
  it('starts fresh for a different user on the same device', () => {
    expect(claimDraft(mine, 'u2')).toEqual({ ownerId: 'u2', lastStep: 'country', draft: emptyDraft });
  });
  it('adopts an unowned draft (first sign-in on this device)', () => {
    expect(claimDraft({ ...mine, ownerId: null }, 'u1')).toEqual({ ...mine, ownerId: 'u1' });
  });
});
