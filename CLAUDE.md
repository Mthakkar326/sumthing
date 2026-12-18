# CLAUDE.md

Guidance for coding sessions working in this repository.

**Living document:** [`docs/PROJECT.md`](docs/PROJECT.md) holds the detailed current state, a dated changelog and the engineering backlog. The repo is public: never put future product or game plans in it, because those live in a private doc outside the repo. **Every PR must update it:** section 1 (current state) when anything it describes changes, and section 2 (changelog) with a dated entry listing the PR's core changes. Read its Known issues before changing game logic.

## What this is

**Sumthing** is a single-page math puzzle game, with no backend. The player gets five number cards and one target card. They must write an expression that uses all five numbers exactly once, with `+ − × ÷` and parentheses, and equals the target. No joining digits together (2 and 3 cannot become 23).

## Stack

- **React 19**, plain JavaScript (`.jsx`, no TypeScript), runtime prop checks with `prop-types`
- **Vite 6** for the dev server and build (`@vitejs/plugin-react`)
- **Tailwind CSS v4** through the `@tailwindcss/vite` plugin. There is no `tailwind.config.js`; setup lives in `src/index.css` (`@import "tailwindcss"` plus a class-based `dark` custom variant)
- **Zustand 5** for game state
- **mathjs** to evaluate expressions
- **lucide-react** for icons
- **ESLint 9** flat config (`eslint.config.js`) with react-hooks and react-refresh plugins

## Layout

```
index.html                 Vite entry; favicon, PWA manifest, theme-color links
vite.config.js             React + Tailwind plugins; dev server on 0.0.0.0:5000, allowedHosts: true
public/                    Static files served as-is (favicons, icons/, manifest.webmanifest)
src/
  main.jsx                 Calls applyInitialTheme(), then mounts <App/>
  App.jsx                  Renders <GameScreen/>
  index.css                Tailwind import + dark variant (the only CSS that is loaded)
  App.css                  Leftover Vite template CSS, not imported anywhere
  test/setup.js            Vitest setup (jest-dom matchers, cleanup between tests)
  **/*.test.js(x)          Unit and component tests, next to the code they test
  store/gameStore.js       Zustand store: numberCards, targetCard, expression, isSolved, error + setters
  utils/
    shuffleDeck.js         buildDeck() makes the 56-card deck; shuffleDeck(rng = Math.random) draws 6 and picks 1 as target → { numberCards, targetCard }
    validateExpression.js  Normalises ×/÷, evaluates with mathjs, checks that the 5 cards are used once each and the result equals the target
    shuffleArray.js        Fisher-Yates copy-shuffle (reorders the cards on screen)
    theme.js               Light/dark toggle saved in localStorage['theme'], falls back to prefers-color-scheme
  components/
    GameScreen.jsx         Main screen. Holds all game handlers (card/operator clicks, submit, reshuffle, new game) and the footer
    Header.jsx             Logo (light/dark SVGs), theme toggle, reset, How to Play
    Card.jsx               Number or target card
    ExpressionInput.jsx    Text input that only accepts digits, operators and parentheses
    ErrorToast.jsx         Error message that clears itself
    SuccessModal.jsx       Win dialog with a "new game" action
    HowToPlayModal.jsx     Rules dialog
    SubmitButton.jsx       Not used by GameScreen at present
  assets/                  Logo SVGs
tests/
  e2e/                     Playwright specs; fixtures.js has the console-error guard and Game helpers (seed, solve, click, type)
  helpers/                 Test-only: seededRandom.js, solver.js (brute-force, exact arithmetic)
playwright.config.js       Runs e2e against `vite preview` of a production build; BASE_URL overrides the target
vitest.config.js           jsdom, setup file, coverage thresholds (utils + store ≥ 90% lines)
.github/workflows/ci.yml   CI on every PR and push to main: lint, coverage, build, Playwright (Chromium + WebKit)
```

How the game flows: `GameScreen` calls `shuffleDeck()` on mount and puts the cards in the store. Clicks append to `expression`. Submit runs `validateExpression(expression, numberCards, targetCard)`. On success it sets `isSolved` and shows `SuccessModal`. On failure it sets `error`, which `ErrorToast` shows, and clears the expression. The game rules live in `validateExpression.js` and the deck mix lives in `shuffleDeck.js`. Change those files, not the components, when a rule changes.

## Commands

Use Node 24, which CI uses. The test tools need at least Node 22.22 (Vitest 5, jsdom 31), so Node 20 will not work. The next PR pins Node 24 with `engines` and `.nvmrc`.

```bash
npm install        # or: npm ci
npm run dev        # Vite dev server at http://localhost:5000
npm run build      # Production build to dist/
npm run preview    # Serve the built dist/ locally
npm run lint       # ESLint
npm test           # Vitest unit + component tests
npm run test:coverage  # Vitest with coverage thresholds
npm run test:e2e   # Playwright against a production build (builds, then serves on :4173)
npm run verify     # lint → coverage → build → e2e; must pass before opening a PR
```

`npm run build` warns that the main chunk is about 870 kB, mostly mathjs. That warning is known.

## Testing

- **Vitest + React Testing Library** (jsdom).
  - Unit tests cover `validateExpression`, `shuffleDeck`, `shuffleArray`, `theme` and the store.
  - Component tests render `GameScreen` with `shuffleDeck` mocked to a fixed deal.
  - `validateExpression.property.test.js` plays 200 seeded deals with the test-only solver.
- **Playwright** (`tests/e2e/`) runs against the production build.
  - Locally: desktop Chrome and Pixel 7. CI adds iPhone 14 (WebKit).
  - The `game` fixture seeds `Math.random` with `addInitScript`, so deals repeat, and uses the solver to play real games by clicking or typing.
  - Every test fails on a console error, a page error or a failed request.
  - Accessibility: axe, gated on critical and serious violations.
  - `screenshots for visual review` saves light and dark screenshots to `test-results/`.
- **Known bugs are pinned with `it.fails`.** These tests pass while the bug exists. When you fix one, remove `.fails` so the test guards the fix. Never delete or skip a failing test to get green.
- **Determinism:** pass a random source (`shuffleDeck(rng)`) or seed the page. Never add test switches or fake data to app code.
- **Cloud sessions:** Chromium and Playwright are preinstalled, so `npm run test:e2e` works as is. Don't run `playwright install`. `@playwright/test` is pinned to 1.63.0 to match the preinstalled browser. If you bump it, CI still works, but cloud sessions then need `executablePath: '/opt/pw-browsers/chromium'`. Pass `--trace off` locally unless you are debugging.

### Before opening a PR (definition of done)

1. Write tests for logic changes first. A bug fix starts with a failing test.
2. Run `npm run verify`. Every step must pass.
3. For anything visible on screen:
   - Look at the screenshots from the `screenshots for visual review` test, light and dark, desktop and mobile.
   - Play at least one full game in the browser. The e2e suite does this; add a spec if the change isn't covered.
4. Update `docs/PROJECT.md`: section 1 if the current state changed, and a dated section 2 entry.
5. In the PR description, list what you ran and the results. That list must match the real output.

## Deployment: Vercel

Production deploys on **Vercel** as a static Vite site. There is no `vercel.json`: Vercel detects the Vite framework preset by itself.

- Build command: `npm run build`
- Output directory: `dist`
- Install command: `npm install`

Pushes to the production branch deploy to production. Other branches and PRs get preview deployments. The app has one page and no client-side routing, so no SPA rewrites are needed. If routes are added later, add a `vercel.json` rewrite to `/index.html`. The app reads no environment variables. If you add one, it must be prefixed `VITE_` for Vite to expose it to client code, and it must be set in the Vercel project settings.

`.replit` and `replit.md` are left over from running the project on Replit. They are **not** how production is deployed. The 0.0.0.0:5000 / `allowedHosts: true` server settings in `vite.config.js` exist for Replit and affect only the dev server, not the Vercel build.

## Conventions

These come from `.cursor/rules/`. Follow them:

- Keep solutions simple. Reuse existing code instead of duplicating it, and don't bring in a new pattern or library when the existing one can do the job.
- Change only what the task needs. Don't refactor unrelated code.
- Keep files under roughly 200–300 lines and split them when they grow past that. `GameScreen.jsx` is close to the limit.
- Never add mock or fake data to dev or prod code paths. Mocks belong only in tests.
- Never overwrite `.env` without asking first.
- Write tests for major functionality.

Code style in the repo: function components with default exports, Tailwind utility classes inline with explicit hex colors (brand yellow `#FACC15`; dark backgrounds `#1C1C1E` / `#38383F`), and every visual element styled for both light and dark via `dark:` variants.
