import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, within, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import GameScreen from './GameScreen';
import useGameStore from '../store/gameStore';
import { shuffleDeck } from '../utils/shuffleDeck';

vi.mock('../utils/shuffleDeck', () => ({ shuffleDeck: vi.fn() }));

const DEAL = { numberCards: [2, 3, 4, 6, 8], targetCard: 13 };
const NEXT_DEAL = { numberCards: [1, 5, 7, 9, 10], targetCard: 20 };
const initialState = useGameStore.getState();

const input = () => screen.getByLabelText('Math expression input');
const numberCards = () => screen.getAllByTestId('number-card');
const cardButton = (value) => numberCards().find((card) => card.textContent === String(value));
const operator = (symbol) => screen.getByRole('button', { name: symbol });

const clickSequence = async (user, tokens) => {
  for (const token of tokens) {
    if (typeof token === 'number') await user.click(cardButton(token));
    else await user.click(operator(token));
  }
};

// 3×4+8÷(6+2) = 13
const WINNING_CLICKS = [3, '×', 4, '+', 8, '÷', '(', 6, '+', 2, ')'];

describe('GameScreen', () => {
  beforeEach(() => {
    useGameStore.setState(initialState, true);
    shuffleDeck.mockReset();
    shuffleDeck.mockReturnValueOnce(DEAL).mockReturnValue(NEXT_DEAL);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('deals the target and five number cards on load', () => {
    render(<GameScreen />);
    expect(screen.getByTestId('target-card')).toHaveTextContent('13');
    expect(numberCards().map((c) => Number(c.textContent))).toEqual([2, 3, 4, 6, 8]);
    expect(input()).toHaveValue('');
  });

  it('builds the expression from card and operator clicks', async () => {
    const user = userEvent.setup();
    render(<GameScreen />);
    await clickSequence(user, WINNING_CLICKS);
    expect(input()).toHaveValue('3×4+8÷(6+2)');
  });

  it('accepts typed input from the keyboard', async () => {
    const user = userEvent.setup();
    render(<GameScreen />);
    await user.type(input(), '3*4+8/(6+2)');
    expect(input()).toHaveValue('3*4+8/(6+2)');
  });

  it('Delete removes the last character', async () => {
    const user = userEvent.setup();
    render(<GameScreen />);
    await clickSequence(user, [3, '+', 4]);
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(input()).toHaveValue('3+');
  });

  it('Shuffle reorders the same five cards and keeps the target', async () => {
    const user = userEvent.setup();
    render(<GameScreen />);
    await user.click(screen.getByRole('button', { name: 'Shuffle' }));
    expect(numberCards().map((c) => Number(c.textContent)).sort((a, b) => a - b)).toEqual([2, 3, 4, 6, 8]);
    expect(screen.getByTestId('target-card')).toHaveTextContent('13');
  });

  it('shows an error and clears the input for a wrong answer', async () => {
    const user = userEvent.setup();
    render(<GameScreen />);
    await clickSequence(user, [2, '+', 3, '+', 4, '+', 6, '+', 8]);
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    expect(screen.getByText('Incorrect, please try again')).toBeInTheDocument();
    expect(input()).toHaveValue('');
  });

  it('shows the error for an incomplete answer, then hides it', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<GameScreen />);
    await clickSequence(user, [3, '+', 4]);
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    expect(screen.getByText('Please use all 5 cards')).toBeInTheDocument();
    await act(async () => {
      vi.advanceTimersByTime(2500);
    });
    expect(screen.queryByText('Please use all 5 cards')).not.toBeInTheDocument();
    expect(useGameStore.getState().error).toBeNull();
  });

  it('shows the success dialog for a correct answer and ignores further input', async () => {
    const user = userEvent.setup();
    render(<GameScreen />);
    await clickSequence(user, WINNING_CLICKS);
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    expect(screen.getByRole('button', { name: 'Play Again' })).toBeInTheDocument();

    await user.click(cardButton(2));
    expect(input()).toHaveValue('3×4+8÷(6+2)');
  });

  it('Play Again deals a new game and clears everything', async () => {
    const user = userEvent.setup();
    render(<GameScreen />);
    await clickSequence(user, WINNING_CLICKS);
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    await user.click(screen.getByRole('button', { name: 'Play Again' }));

    expect(screen.queryByRole('button', { name: 'Play Again' })).not.toBeInTheDocument();
    expect(screen.getByTestId('target-card')).toHaveTextContent('20');
    expect(numberCards().map((c) => Number(c.textContent))).toEqual([1, 5, 7, 9, 10]);
    expect(input()).toHaveValue('');
  });

  it('the header New Game button deals a new game', async () => {
    const user = userEvent.setup();
    render(<GameScreen />);
    await clickSequence(user, [3, '+']);
    await user.click(screen.getByTitle('New Game'));
    expect(screen.getByTestId('target-card')).toHaveTextContent('20');
    expect(input()).toHaveValue('');
  });

  it('the header theme button toggles dark mode', async () => {
    const user = userEvent.setup();
    render(<GameScreen />);
    await user.click(screen.getByTitle('Toggle Theme'));
    expect(document.documentElement).toHaveClass('dark');
    await user.click(screen.getByTitle('Toggle Theme'));
    expect(document.documentElement).not.toHaveClass('dark');
  });

  it('opens and closes How to Play', async () => {
    const user = userEvent.setup();
    render(<GameScreen />);
    await user.click(screen.getByRole('button', { name: 'How to Play' }));
    const heading = screen.getByRole('heading', { name: 'How To Play' });
    const dialog = heading.parentElement;
    expect(within(dialog).getByText('You must use all five number cards.')).toBeInTheDocument();
    expect(document.body.style.overflow).toBe('hidden');

    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('heading', { name: 'How To Play' })).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');
  });
});
