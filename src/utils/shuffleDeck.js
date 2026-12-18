// Card distribution: [first value, last value, copies of each value]
const DECK_DISTRIBUTION = [
  [1, 6, 3],
  [7, 10, 4],
  [11, 17, 2],
  [18, 25, 1],
];

/**
 * Builds the unshuffled 56-card deck.
 * @returns {number[]}
 */
export const buildDeck = () => {
  const deck = [];
  for (const [first, last, copies] of DECK_DISTRIBUTION) {
    for (let value = first; value <= last; value++) {
      for (let j = 0; j < copies; j++) {
        deck.push(value);
      }
    }
  }
  return deck;
};

/**
 * Shuffles the 56-card deck and deals 6 cards: 5 number cards and 1 target card.
 * @param {() => number} [rng=Math.random] - Random source returning [0, 1); injectable for tests
 * @returns {{ numberCards: number[], targetCard: number }}
 */
export const shuffleDeck = (rng = Math.random) => {
  const deck = buildDeck();

  // Fisher-Yates shuffle algorithm
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  // Draw 6 cards
  const drawnCards = deck.slice(0, 6);

  // Select one card as target and the rest as number cards
  const targetIndex = Math.floor(rng() * 6);
  const targetCard = drawnCards[targetIndex];
  const numberCards = drawnCards.filter((_, index) => index !== targetIndex);

  return {
    numberCards,
    targetCard
  };
};
