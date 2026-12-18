import { describe, it, expect } from 'vitest';
import { validateExpression } from './validateExpression';

const CARDS = [2, 3, 4, 6, 8];

describe('validateExpression', () => {
  describe('accepts valid answers', () => {
    it('respects order of operations and parentheses', () => {
      expect(validateExpression('3*4+8/(6+2)', CARDS, 13)).toEqual({ success: true });
    });

    it('accepts the × and ÷ symbols from the operator buttons', () => {
      expect(validateExpression('3×4+8÷(6+2)', CARDS, 13)).toEqual({ success: true });
    });

    it('ignores whitespace', () => {
      expect(validateExpression(' 3 * 4 + 8 / ( 6 + 2 ) ', CARDS, 13)).toEqual({ success: true });
    });

    it('accepts duplicate card values when each copy is used once', () => {
      expect(validateExpression('3+3+4+6+8', [3, 3, 4, 6, 8], 24)).toEqual({ success: true });
    });

    it('accepts non-integer intermediate results that end on the target', () => {
      expect(validateExpression('(6/4)*8+3-2', [6, 4, 8, 3, 2], 13)).toEqual({ success: true });
    });
  });

  describe('rejects invalid answers', () => {
    it('rejects an expression that does not evaluate', () => {
      expect(validateExpression('3+*4', CARDS, 13)).toEqual({ success: false, error: 'Please use a valid equation' });
    });

    it('rejects an empty expression', () => {
      expect(validateExpression('', CARDS, 13).success).toBe(false);
    });

    it('rejects fewer than five numbers', () => {
      expect(validateExpression('3*4+1', CARDS, 13)).toEqual({ success: false, error: 'Please use all 5 cards' });
    });

    it('rejects more than five numbers', () => {
      expect(validateExpression('2+3+4+6+8-2', CARDS, 19)).toEqual({ success: false, error: 'Please use all 5 cards' });
    });

    it('rejects a number that was not dealt', () => {
      expect(validateExpression('2+3+4+6+9', CARDS, 24)).toEqual({
        success: false,
        error: 'You can only use the provided number cards',
      });
    });

    it('rejects using a card more often than it was dealt', () => {
      expect(validateExpression('3+3+4+6+8', CARDS, 24)).toEqual({
        success: false,
        error: 'You can only use each number once',
      });
    });

    it('rejects a valid expression with the wrong result', () => {
      expect(validateExpression('2+3+4+6+8', CARDS, 13)).toEqual({
        success: false,
        error: 'Incorrect, please try again',
      });
    });
  });

  // Known gaps (see docs/PROJECT.md → Known issues). These tests are marked
  // `it.fails`: they pass while the bug exists and will start failing once it is
  // fixed, at which point remove `.fails` so they guard the fix.
  describe('known gaps: answers the rules forbid but the validator accepts', () => {
    it.fails('rejects factorial (3! = 6)', () => {
      expect(validateExpression('3!+2+4-6+8', CARDS, 14).success).toBe(false);
    });

    it.fails('rejects decimals that join digits (2.4 and 3.6)', () => {
      expect(validateExpression('2.4+3.6+8', CARDS, 14).success).toBe(false);
    });

    it.fails('rejects the ^ power operator', () => {
      expect(validateExpression('2^3+8-6+4', CARDS, 14).success).toBe(false);
    });

    it.fails('rejects the % modulo operator', () => {
      expect(validateExpression('8%3+2+4+6', CARDS, 14).success).toBe(false);
    });

    it.fails('rejects scientific notation (6e2 = 600)', () => {
      expect(validateExpression('6e2/(3*8)-4', [6, 2, 3, 8, 4], 21).success).toBe(false);
    });

    it.fails('rejects function calls such as sqrt', () => {
      expect(validateExpression('sqrt(4)*3+2+6+8', CARDS, 22).success).toBe(false);
    });
  });

  describe('known gaps: valid answers the validator rejects', () => {
    it.fails('accepts exact answers that floating point rounds off ((24-14)*((6/5)-1) = 2)', () => {
      expect(validateExpression('(24-14)*((6/5)-1)', [6, 14, 1, 24, 5], 2)).toEqual({ success: true });
    });
  });
});
