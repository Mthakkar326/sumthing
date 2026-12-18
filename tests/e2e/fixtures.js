import { test as base, expect } from '@playwright/test';
import { solutions } from '../helpers/solver.js';
import { validateExpression } from '../../src/utils/validateExpression.js';

/**
 * Shared fixtures:
 * - every test fails if the page logs a console error, throws, or a request fails
 * - `game` helpers to seed deals, read cards and play moves
 */
export const test = base.extend({
  page: async ({ page }, provide) => {
    const problems = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') problems.push(`console error: ${msg.text()}`);
    });
    page.on('pageerror', (err) => problems.push(`page error: ${err.message}`));
    page.on('requestfailed', (req) => problems.push(`request failed: ${req.url()} ${req.failure()?.errorText}`));
    page.on('response', (res) => {
      if (res.status() >= 400) problems.push(`HTTP ${res.status()}: ${res.url()}`);
    });
    await provide(page);
    expect(problems, 'browser console errors, page errors or failed requests').toEqual([]);
  },

  game: async ({ page }, provide) => {
    await provide(new Game(page));
  },
});

export { expect };

class Game {
  constructor(page) {
    this.page = page;
    this.input = page.getByLabel('Math expression input');
    this.target = page.getByTestId('target-card');
    this.numberCards = page.getByTestId('number-card');
    this.submitButton = page.getByRole('button', { name: 'Submit' });
  }

  /** Replace Math.random with a seeded generator before the app loads, so the deal is repeatable. */
  async seed(seed) {
    await this.page.addInitScript((s) => {
      let a = s >>> 0;
      Math.random = () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }, seed);
  }

  async open() {
    await this.page.goto('/');
    await expect(this.numberCards).toHaveCount(5);
  }

  async deal() {
    const numberCards = (await this.numberCards.allTextContents()).map(Number);
    const targetCard = Number(await this.target.textContent());
    return { numberCards, targetCard };
  }

  /** A solution for the current deal that the game's validator accepts. */
  async findSolution() {
    const { numberCards, targetCard } = await this.deal();
    for (const expr of solutions(numberCards, targetCard)) {
      if (validateExpression(expr, numberCards, targetCard).success) return expr;
    }
    throw new Error(`No accepted solution for ${numberCards} → ${targetCard}`);
  }

  /** Enter an expression with on-screen buttons only: number cards and operator keys. */
  async clickExpression(expr) {
    const used = new Set();
    for (const token of expr.match(/\d+|[-+*/()]/g)) {
      if (/\d/.test(token)) {
        const count = await this.numberCards.count();
        let clicked = false;
        for (let i = 0; i < count; i++) {
          if (used.has(i)) continue;
          const card = this.numberCards.nth(i);
          if ((await card.textContent()) === token) {
            await card.click();
            used.add(i);
            clicked = true;
            break;
          }
        }
        if (!clicked) throw new Error(`No unused card ${token}`);
      } else {
        const label = { '*': '×', '/': '÷' }[token] || token;
        await this.page.getByRole('button', { name: label, exact: true }).click();
      }
    }
  }

  async typeExpression(expr) {
    await this.input.click();
    await this.input.pressSequentially(expr);
  }

  async submit() {
    await this.submitButton.click();
  }
}
