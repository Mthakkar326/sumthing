import AxeBuilder from '@axe-core/playwright';
import { test, expect } from './fixtures.js';

test.describe('app shell', () => {
  test('theme toggle switches to dark mode and survives a reload', async ({ page, game }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await game.open();
    const html = page.locator('html');
    await expect(html).not.toHaveClass(/dark/);
    await page.getByTitle('Toggle Theme').click();
    await expect(html).toHaveClass(/dark/);
    await page.reload();
    await expect(html).toHaveClass(/dark/);
  });

  test('follows the system dark preference on first visit', async ({ page, game }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await game.open();
    await expect(page.locator('html')).toHaveClass(/dark/);
  });

  test('How to Play opens and closes', async ({ page, game }) => {
    await game.open();
    await page.getByRole('button', { name: 'How to Play' }).click();
    await expect(page.getByRole('heading', { name: 'How To Play' })).toBeVisible();
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(page.getByRole('heading', { name: 'How To Play' })).toBeHidden();
  });

  test('the PWA manifest and icons are served', async ({ page, request, game }) => {
    await game.open();
    const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href');
    const manifest = await request.get(manifestHref);
    expect(manifest.ok()).toBe(true);
    const { icons } = await manifest.json();
    for (const href of [...icons.map((i) => i.src), '/icons/apple-touch-icon.png', '/favicon.ico', '/favicon-32x32.png']) {
      expect((await request.get(href)).ok(), href).toBe(true);
    }
  });

  test('the layout fits the screen without horizontal scrolling', async ({ page, game }) => {
    await game.open();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('has no critical or serious accessibility violations', async ({ page, game }) => {
    await game.open();
    const results = await new AxeBuilder({ page }).analyze();
    const blocking = results.violations.filter((v) => ['critical', 'serious'].includes(v.impact));
    expect(blocking.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });
});

// Not assertions: saves light and dark screenshots of the starting screen for a
// person or agent to look at (test-results/, and the HTML report in CI).
test('screenshots for visual review', async ({ page, game }, testInfo) => {
  await game.seed(1);
  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme });
    await game.open();
    await testInfo.attach(`${colorScheme}.png`, { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
  }
});
