import { describe, it, expect } from 'vitest';
import { validateExpression } from './validateExpression';
import { shuffleDeck } from './shuffleDeck';
import { seededRandom } from '../../tests/helpers/seededRandom';
import { solve, solutions } from '../../tests/helpers/solver';

// Property tests: a test-only solver (exact arithmetic) plays seeded deals and
// the real validator must agree with it.
const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);

describe('validateExpression against the solver', () => {
  it('accepts at least one solver solution for each of 200 seeded deals', () => {
    for (const seed of SEEDS) {
      const { numberCards, targetCard } = shuffleDeck(seededRandom(seed));
      let accepted = false;
      for (const expr of solutions(numberCards, targetCard)) {
        if (validateExpression(expr, numberCards, targetCard).success) {
          accepted = true;
          break;
        }
      }
      expect(accepted, `seed ${seed}: ${numberCards} → ${targetCard}`).toBe(true);
    }
  });

  // Known gap: floating-point rounding rejects some exact answers (docs/PROJECT.md → Known issues).
  it.fails('accepts the first solver solution for every seeded deal', () => {
    for (const seed of SEEDS) {
      const { numberCards, targetCard } = shuffleDeck(seededRandom(seed));
      const expr = solve(numberCards, targetCard);
      expect(validateExpression(expr, numberCards, targetCard).success, `seed ${seed}: ${expr}`).toBe(true);
    }
  });
});
