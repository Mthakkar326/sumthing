import { describe, it, expect, beforeEach } from 'vitest';
import useGameStore from './gameStore';

const initialState = useGameStore.getState();

describe('gameStore', () => {
  beforeEach(() => useGameStore.setState(initialState, true));

  it('starts empty', () => {
    const state = useGameStore.getState();
    expect(state.numberCards).toEqual([]);
    expect(state.targetCard).toBeNull();
    expect(state.expression).toBe('');
    expect(state.isSolved).toBe(false);
    expect(state.error).toBeNull();
  });

  it('sets cards, target, error and solved state', () => {
    const s = useGameStore.getState();
    s.setNumberCards([1, 2, 3, 4, 5]);
    s.setTargetCard(9);
    s.setError('oops');
    s.setSolved(true);
    const state = useGameStore.getState();
    expect(state.numberCards).toEqual([1, 2, 3, 4, 5]);
    expect(state.targetCard).toBe(9);
    expect(state.error).toBe('oops');
    expect(state.isSolved).toBe(true);
  });

  it('builds, replaces and clears the expression', () => {
    const s = useGameStore.getState();
    s.appendToExpression('3');
    s.appendToExpression('+');
    expect(useGameStore.getState().expression).toBe('3+');
    s.setExpression('4*2');
    expect(useGameStore.getState().expression).toBe('4*2');
    s.clearExpression();
    expect(useGameStore.getState().expression).toBe('');
  });
});
