/** Copy for the People deck once there's nobody left to swipe. */
export function caughtUpCopy({ checked, revisiting }: { checked: boolean; revisiting: boolean }) {
  if (revisiting) {
    return {
      title: 'That’s everyone you passed',
      body: checked ? 'Checked just now. Nobody new yet.' : 'You’ve seen everyone again. New students join every day.',
      showRevisit: false,
    };
  }
  return {
    title: 'You’re all caught up',
    body: checked
      ? 'Checked just now. Nobody new yet. Try widening your areas or budget in Profile, or look at people you passed.'
      : 'No one new right now. New students join every day, or widen your areas or budget.',
    showRevisit: true,
  };
}
