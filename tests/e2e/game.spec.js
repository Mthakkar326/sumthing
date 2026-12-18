import { test, expect } from './fixtures.js';

// Fixed seeds make each run repeatable. Every deal tested so far has a solution;
// findSolution() throws loudly if a seed ever does not.
const SEEDS = [1, 2, 3];

test.describe('playing a game', () => {
  test('loads with a target, five number cards and an empty input', async ({ page, game }) => {
    await game.open();
    await expect(page).toHaveTitle('Sumthing');
    await expect(game.target).toHaveText(/^\d+$/);
    await expect(game.input).toHaveValue('');
  });

  for (const seed of SEEDS) {
    test(`solves seeded deal ${seed} by clicking the on-screen buttons`, async ({ page, game }) => {
      await game.seed(seed);
      await game.open();
      const solution = await game.findSolution();
      await game.clickExpression(solution);
      await expect(game.input).toHaveValue(solution.replace(/\*/g, '×').replace(/\//g, '÷'));
      await game.submit();

      const playAgain = page.getByRole('button', { name: 'Play Again' });
      await expect(playAgain).toBeVisible();
      await playAgain.click();
      await expect(playAgain).toBeHidden();
      await expect(game.input).toHaveValue('');
      await expect(game.numberCards).toHaveCount(5);
    });
  }

  test('solves a deal by typing on the keyboard', async ({ page, game }) => {
    await game.seed(7);
    await game.open();
    const solution = await game.findSolution();
    await game.typeExpression(solution);
    await expect(game.input).toHaveValue(solution);
    await game.submit();
    await expect(page.getByRole('button', { name: 'Play Again' })).toBeVisible();
  });

  test('a wrong answer shows an error, clears the input, and the error fades', async ({ page, game }) => {
    await game.seed(1);
    await game.open();
    const { numberCards, targetCard } = await game.deal();
    const sum = numberCards.reduce((a, b) => a + b, 0);
    const wrong = sum === targetCard ? numberCards.join('*') : numberCards.join('+');
    await game.typeExpression(wrong);
    await game.submit();

    const error = page.getByText('Incorrect, please try again');
    await expect(error).toHaveCSS('opacity', '1');
    await expect(game.input).toHaveValue('');
    await expect(error).toBeHidden({ timeout: 5000 });
  });

  test('an incomplete answer asks for all five cards', async ({ page, game }) => {
    await game.open();
    await game.numberCards.first().click();
    await game.submit();
    await expect(page.getByText('Please use all 5 cards')).toHaveCSS('opacity', '1');
  });

  test('Delete and Shuffle edit the input and reorder the cards', async ({ page, game }) => {
    await game.open();
    const before = await game.deal();
    await game.numberCards.first().click();
    await page.getByRole('button', { name: '+', exact: true }).click();
    await page.getByRole('button', { name: 'Delete' }).click();
    await expect(game.input).toHaveValue(String(before.numberCards[0]));

    await page.getByRole('button', { name: 'Shuffle' }).click();
    const after = await game.deal();
    expect([...after.numberCards].sort((a, b) => a - b)).toEqual([...before.numberCards].sort((a, b) => a - b));
    expect(after.targetCard).toBe(before.targetCard);
  });

  test('New Game in the header clears the input', async ({ page, game }) => {
    await game.open();
    await game.numberCards.first().click();
    await page.getByTitle('New Game').click();
    await expect(game.input).toHaveValue('');
    await expect(game.numberCards).toHaveCount(5);
  });
});
