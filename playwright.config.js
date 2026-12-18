import { defineConfig, devices } from '@playwright/test';

const isCI = !!process.env.CI;
const PORT = 4173;

// Locally (including Claude Code cloud sessions) only Chromium is installed, so
// WebKit projects run in CI only, where `npx playwright install` adds them.
const projects = [
  { name: 'desktop-chrome', use: { ...devices['Desktop Chrome'] } },
  { name: 'mobile-chrome', use: { ...devices['Pixel 7'] } },
];
if (isCI) {
  projects.push({ name: 'mobile-safari', use: { ...devices['iPhone 14'] } });
}

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  use: {
    // BASE_URL lets the same suite run against a deployed site (e.g. a Vercel preview).
    baseURL: process.env.BASE_URL || `http://localhost:${PORT}`,
    trace: isCI ? 'retain-on-failure' : 'off',
    screenshot: 'only-on-failure',
  },
  projects,
  // Tests run against the production build (what Vercel ships), not the dev server.
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
        url: `http://localhost:${PORT}`,
        reuseExistingServer: !isCI,
        timeout: 120_000,
      },
});
