import { render, screen } from '@testing-library/react-native';

import { MatchBreakdown } from './MatchBreakdown';

describe('MatchBreakdown', () => {
  it('shows a row per known category, the reasons, warnings and summary', async () => {
    await render(
      <MatchBreakdown
        categories={[
          { category: 'budget', score: 96, weight: 15, known: true },
          { category: 'cleanliness', score: 50, weight: 10, known: false },
          { category: 'guests', score: 40, weight: 5, known: true },
        ]}
        reasons={['Similar budgets']}
        warnings={['You prefer fewer guests']}
        summary="You have similar budgets and some lifestyle preferences in common."
      />,
    );
    expect(screen.getByText('Budget — 96%')).toBeTruthy();
    expect(screen.getByText('Guests — 40%')).toBeTruthy();
    expect(screen.queryByText(/Cleanliness/)).toBeNull();
    expect(screen.getByText('✓ Similar budgets')).toBeTruthy();
    expect(screen.getByText('⚠ You prefer fewer guests')).toBeTruthy();
    expect(screen.getByText('You have similar budgets and some lifestyle preferences in common.')).toBeTruthy();
  });
});
