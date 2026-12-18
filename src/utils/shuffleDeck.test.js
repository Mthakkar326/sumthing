import { describe, it, expect, vi, afterEach } from 'vitest';
import { buildDeck, shuffleDeck } from './shuffleDeck';
import { seededRandom } from '../../tests/helpers/seededRandom';

const countOf = (values) => values.reduce((m, v) => m.set(v, (m.get(v) || 0) + 1), new Map());

const EXPECTED_COPIES = (value) => {
  if (value <= 6) return 3;
  if (value <= 10) return 4;
  if (value <= 17) return 2;
  return 1;
};

describe('buildDeck', () => {
  it('builds 56 cards with the documented distribution', () => {
    const deck = buildDeck();
    expect(deck).toHaveLength(56);
    const counts = countOf(deck);
    expect([...counts.keys()].sort((a, b) => a - b)).toEqual(Array.from({ length: 25 }, (_, i) => i + 1));
    for (const [value, count] of counts) {
      expect(count, `copies of ${value}`).toBe(EXPECTED_COPIES(value));
    }
  });
});

describe('shuffleDeck', () => {
  afterEach(() => vi.restoreAllMocks());

  it('deals five number cards and one target card', () => {
    const { numberCards, targetCard } = shuffleDeck(seededRandom(1));
    expect(numberCards).toHaveLength(5);
    expect(Number.isInteger(targetCard)).toBe(true);
  });

  it('never deals more copies of a value than the deck holds', () => {
    for (let seed = 1; seed <= 500; seed++) {
      const { numberCards, targetCard } = shuffleDeck(seededRandom(seed));
      for (const [value, count] of countOf([...numberCards, targetCard])) {
        expect(value).toBeGreaterThanOrEqual(1);
        expect(value).toBeLessThanOrEqual(25);
        expect(count).toBeLessThanOrEqual(EXPECTED_COPIES(value));
      }
    }
  });

  it('is deterministic for a given random source', () => {
    expect(shuffleDeck(seededRandom(42))).toEqual(shuffleDeck(seededRandom(42)));
    expect(shuffleDeck(seededRandom(42))).not.toEqual(shuffleDeck(seededRandom(43)));
  });

  it('uses Math.random by default', () => {
    const spy = vi.spyOn(Math, 'random').mockReturnValue(0);
    shuffleDeck();
    expect(spy).toHaveBeenCalled();
  });
});
