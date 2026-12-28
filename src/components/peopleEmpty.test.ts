import { caughtUpCopy } from './peopleEmpty';

describe('caughtUpCopy', () => {
  it('before any re-check, explains and offers both actions', () => {
    const c = caughtUpCopy({ checked: false, revisiting: false });
    expect(c.title).toBe('You’re all caught up');
    expect(c.showRevisit).toBe(true);
  });
  it('after a re-check that found nobody, says so instead of looking unchanged', () => {
    expect(caughtUpCopy({ checked: true, revisiting: false }).body).toMatch(/^Checked just now/);
  });
  it('when already reviewing passes, does not offer to review passes again', () => {
    const c = caughtUpCopy({ checked: false, revisiting: true });
    expect(c.showRevisit).toBe(false);
    expect(c.title).toBe('That’s everyone you passed');
  });
});
