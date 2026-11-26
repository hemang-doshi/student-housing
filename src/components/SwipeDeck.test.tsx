import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { SwipeDeck } from './SwipeDeck';

// Gesture layer is native-only; render cards plainly in tests.
jest.mock('./SwipeableCard', () => ({ SwipeableCard: ({ children }: { children: unknown }) => children }));

const items = [{ id: 'a', name: 'Card A' }, { id: 'b', name: 'Card B' }];

describe('SwipeDeck', () => {
  it('advances exactly once when Like is tapped twice quickly', async () => {
    const onLike = jest.fn();
    await render(<SwipeDeck items={items} onLike={onLike} onPass={jest.fn()} renderCard={(i) => <Text>{i.name}</Text>} />);
    const like = screen.getByTestId('deck-like');
    await fireEvent.press(like);
    await fireEvent.press(like);
    expect(onLike).toHaveBeenCalledTimes(1);
    expect(onLike).toHaveBeenCalledWith('a');
    expect(screen.getByText('Card B')).toBeTruthy();
    expect(screen.queryByText('Card A')).toBeNull();
  });

  it('pass moves on (taps spaced out) and shows the empty state at the end', async () => {
    jest.useFakeTimers();
    const onPass = jest.fn();
    await render(<SwipeDeck items={items} onLike={jest.fn()} onPass={onPass} renderCard={(i) => <Text>{i.name}</Text>}
      empty={<Text>No more people</Text>} />);
    await fireEvent.press(screen.getByTestId('deck-pass'));
    jest.advanceTimersByTime(500);
    await fireEvent.press(screen.getByTestId('deck-pass'));
    jest.useRealTimers();
    expect(onPass.mock.calls).toEqual([['a'], ['b']]);
    expect(screen.getByText('No more people')).toBeTruthy();
  });
});
