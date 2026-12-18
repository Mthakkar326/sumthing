# Sumthing project document

This document is kept up to date: **every pull request updates section 1 if the current state changed, and adds an entry to section 2.** Section 3 lists agreed engineering work that isn't done yet. Sections 4 and 5 describe how we test and how we work. Update them whenever the process or tools change.

- [1. Current state](#1-current-state)
- [2. Changelog](#2-changelog)
- [3. Engineering backlog](#3-engineering-backlog)
- [4. Testing process](#4-testing-process)
- [5. Working setup](#5-working-setup)

---

## 1. Current state

_Last updated: 2026-12-18 (hygiene and toolchain PR)._

### What the game is

Sumthing is a mental-math puzzle that runs entirely in the browser. You get one yellow **target card** and five **number cards**. You write an equation that uses all five numbers exactly once, with `+ − × ÷` and parentheses, and equals the target. You can't join digits together (2 and 3 cannot become 23). A correct answer shows a success message with **Play Again**. A wrong one shows a short error and clears the input.

- **Deck:** 56 cards. Values 1–6 have 3 copies each, 7–10 have 4, 11–17 have 2, and 18–25 have 1. Each game shuffles the deck, deals 6 cards and picks one at random as the target.
- **Input:** tap the number cards and operator buttons, or type. Typing allows only digits, `+ - * / ( )`, Backspace and the arrow keys.
- **Controls:**
  - **Delete** removes the last character.
  - **Shuffle** (circular arrows) reorders the five cards.
  - **Submit** checks the answer.
  - The header has a theme toggle (light bulb), **New Game** (crossed arrows) and **How to Play** (question mark).
- **Theme:** light or dark. It follows the system setting until the player picks one, then remembers the choice in `localStorage`.
- **Installable** as a home-screen app (PWA manifest and icons). There is no offline service worker.
- **No backend, accounts, analytics or environment variables.**

### Stack and versions

Versions are the ones installed from `package-lock.json` as of the date above.

| Area | Tool | Version |
|---|---|---|
| UI | React, React DOM | 19.2.4 |
| Build and dev server | Vite (+ `@vitejs/plugin-react` 4.x) | 6.4.6 |
| Styling | Tailwind CSS via `@tailwindcss/vite` (no config file; set up in `src/index.css`) | 4.3.5 |
| State | Zustand | 5.0.4 |
| Expression evaluation | mathjs | 14.9.1 |
| Icons | lucide-react | 0.511.0 |
| Lint | ESLint 9 flat config, react-hooks and react-refresh plugins | 9.27.0 |
| Unit and component tests | Vitest + jsdom + React Testing Library + user-event | Vitest 5.1.2 |
| End-to-end tests | Playwright (`@playwright/test`, pinned) + axe-core | 1.63.0 |
| CI | GitHub Actions (`.github/workflows/ci.yml`) | — |
| Runtime | Node (`engines` + `.nvmrc`; used by CI and Vercel) | 24.x |
| Hosting | Vercel (static Vite build) | — |

Build tools (Vite, Tailwind, test tools) are all devDependencies. The only runtime dependencies are React, React DOM, Zustand, mathjs and lucide-react.

### Folder layout

```
src/
  main.jsx, App.jsx        Entry point: applies the saved theme, renders GameScreen
  components/              GameScreen (main screen and handlers), Header, Card, ExpressionInput,
                           ErrorToast, SuccessModal, HowToPlayModal
  store/gameStore.js       Zustand store: cards, target, expression, solved, error
  utils/                   shuffleDeck (deck and deal), validateExpression (rules),
                           shuffleArray, theme
  test/setup.js            Vitest setup (jest-dom matchers, cleanup)
  **/*.test.js(x)          Unit and component tests, next to the code they test
tests/
  e2e/                     Playwright specs and shared fixtures
  helpers/                 Test-only helpers: seeded random generator, brute-force solver
public/                    Favicons, PWA icons, manifest
docs/PROJECT.md            This document
.github/workflows/ci.yml   CI: lint, unit tests with coverage, build, Playwright
```

The game rules live in `src/utils/validateExpression.js`. The deck mix lives in `src/utils/shuffleDeck.js`. `shuffleDeck(rng)` accepts a random source so tests can make deals repeatable. The app always uses `Math.random`.

### How to run, test and deploy

```bash
npm ci                    # install
npm run dev               # dev server on http://localhost:5173 (localhost only; add -- --host for LAN)
npm run build             # production build to dist/
npm run preview           # serve dist/ on http://localhost:4173
npm run lint              # ESLint
npm test                  # Vitest unit and component tests
npm run test:coverage     # same, with coverage thresholds (utils and store ≥ 90% lines)
npm run test:e2e          # Playwright against a production build served by vite preview
npm run verify            # all of the above, in order; must pass before a PR is opened
```

- **Unit and component tests (Vitest):**
  - Rules, deck, store and theme.
  - The game screen with a fixed deal: clicks, typing, delete, shuffle, wrong and right answers, Play Again, New Game, theme, How to Play.
  - A property test where a brute-force solver plays 200 seeded deals and the validator must accept its answers.
- **End-to-end tests (Playwright):**
  - Run against the production build, on desktop Chrome and Pixel 7 locally, plus iPhone 14 (WebKit) in CI.
  - Seeded deals are solved by clicking and by typing.
  - Also covered: wrong and incomplete answers, delete, shuffle, new game, theme (including after a reload), How to Play, PWA files, no horizontal scroll, and no critical or serious axe accessibility violations.
  - Every test fails if the page logs a console error or a request fails.
  - A screenshot test saves light and dark screenshots for review.
- **Known gaps** are pinned by tests marked `it.fails`. Those tests pass while the bug exists. Once a bug is fixed, remove `.fails` so the test guards the fix.
- **CI** (GitHub Actions) runs on every pull request and every push to `main`:
  - Job 1: lint, unit tests with coverage, build.
  - Job 2: Playwright on Chromium and WebKit, with the HTML report uploaded as an artifact.
- **Deploy:**
  - Vercel builds every push. `main` goes to production, and other branches and PRs get preview deployments.
  - Vercel detects Vite automatically (`npm run build`, output in `dist/`). There is no `vercel.json` yet.

### Known issues

These are tracked by `it.fails` tests unless noted otherwise.

1. **The validator accepts answers the rules forbid**, because the expression goes straight into mathjs `evaluate()`:
   - factorial (`3!`)
   - decimals that join digits (`2.4+3.6+8` counts as using 2, 4, 3, 6 and 8)
   - `^` power, `%` modulo
   - scientific notation (`6e2`)
   - function calls like `sqrt(4)`
2. **The validator rejects some valid answers** because it compares floating-point results exactly. For example, `(24-14)*((6/5)-1)` = 2 is rejected (it evaluates to 1.9999999999999996). Across 500 seeded deals, 1,576 valid solutions were rejected. Every deal still had at least one accepted solution.
3. **Pasting skips the keyboard filter** in the expression input, which makes issue 1 reachable without typing tricks.
4. **Security: mathjs 14.x (installed 14.9.1) has a high-severity advisory** ("unsafe object property setter"), and user input reaches it. Fix: upgrade to ≥ 15.1.2, or replace `evaluate()` with a small parser that only allows integers, `+ − × ÷` and parentheses. The parser would also fix issues 1 and 2 and shrink the bundle.
5. **`npm audit` reports 1 issue** (the mathjs advisory above). All tooling advisories were cleared in the hygiene PR.
6. **The bundle is about 873 kB** (258 kB gzipped), mostly mathjs.
7. **Accessibility (moderate, not gated):** the page has no `<h1>`, and some content sits outside landmark regions (axe rules `page-has-heading-one` and `region`).

---

## 2. Changelog

Newest first. One entry per pull request or version, with its date and core changes.

### 2026-12-18 — Hygiene and toolchain (PR #3)
- Pinned Node 24 (`engines` in `package.json`, `.nvmrc`). CI now reads `.nvmrc`.
- Removed the `server` block from `vite.config.js`. The dev server no longer listens on all network interfaces with every host allowed. It now uses Vite's defaults (localhost:5173).
- Removed the leftover Replit files (`.replit`, `replit.md`) and the `.cursor/` rules. Claude Code with CLAUDE.md is the only agent setup now.
- Dependencies:
  - moved `@tailwindcss/vite` to devDependencies
  - removed unused `prop-types`, `autoprefixer`, `postcss`
  - `npm audit fix`: Vite 6.4.6, Tailwind 4.3.5, mathjs 14.9.1
  - audit issues went from 37 to 1 (mathjs, which needs the major upgrade or the parser rewrite)
- Removed dead code: `SubmitButton.jsx`, `App.css`, `react.svg`, `vite.svg`, all `propTypes` blocks (React 19 ignores them), and the unreachable `'backspace'` branch in `GameScreen`.
- No change in behavior. Tests unchanged and passing. Screenshots compared pixel by pixel against the previous build.

### 2026-12-18 — Testing and CI (PR #2)
- Added Vitest + React Testing Library unit and component tests, with coverage thresholds for `src/utils` and `src/store`.
- Added a test-only brute-force solver and a seeded random generator (`tests/helpers/`), plus a property test that plays 200 seeded deals.
- Added Playwright end-to-end tests against the production build:
  - games are actually played and solved
  - axe accessibility check
  - console-error and failed-request guard
  - light and dark screenshots
- Added `npm test`, `test:coverage`, `test:e2e` and `verify` scripts, and a GitHub Actions CI workflow (SHA-pinned actions, read-only permissions).
- Pinned the known validator and input gaps with `it.fails` tests (see Known issues).
- Testability changes with no change in behavior:
  - `shuffleDeck(rng = Math.random)` and a new `buildDeck()`
  - `data-testid` on cards
- Fixed both existing lint problems:
  - removed the unused, hard-coded `time` value from `SuccessModal`, `GameScreen` and `validateExpression`
  - completed the `useEffect` dependency list in `GameScreen`
- Replaced Jest, which was never configured, with Vitest.
- Added this document: current state, changelog, engineering backlog, testing process, working setup. Linked it from README and CLAUDE.md.

### 2026-12-18 — CLAUDE.md (PR #1)
- Added `CLAUDE.md` describing the stack, layout, commands, testing status and Vercel deployment for coding sessions.

### Before this changelog (from git history)
- **2026-02-07:** set up to run on Replit (port 5000, open dev-server hosts). Updated React and React DOM to the patched 19.2.x release for security fixes.
- **2025-05-25:** changed how Delete works. Clarified the How to Play instructions.
- **2025-05-19:** first version of the game: React + Vite + Tailwind + Zustand + mathjs. Added README, MIT license, logo, footer, favicons, PWA manifest and home-screen icons.

---

## 3. Engineering backlog

Technical work that has been agreed but not done yet. Remove an item when the PR that does it merges. Product and game ideas don't go here (see section 5).

- Safe expression evaluation: a parser that allows only integers, `+ − × ÷` and parentheses, with exact arithmetic. Turns the `it.fails` tests green.
- `vercel.json` security headers (CSP and others) and caching for hashed assets.
- A Playwright smoke test against each Vercel preview deployment (needs a Protection Bypass secret if previews are protected).
- Dependabot for npm and GitHub Actions, and branch protection on `main` with CI as a required check.
- Trim CLAUDE.md, and add `.claude/settings.json` with a lint-after-edit hook.
- Major upgrades: Vite 8, ESLint 10, lucide-react 1.x.

---

## 4. Testing process

_Last updated: 2026-12-18._ Every change goes through these steps, in order. ✅ = in place today, 🔜 = agreed but not set up yet.

1. ✅ **Local checks before a PR is opened** (by the Claude Code session): `npm run verify` runs these steps and every one must pass.
   - lint
   - unit and component tests with coverage thresholds
   - production build
   - Playwright browser tests: real games played on desktop and mobile Chrome, accessibility, no console errors

   For changes you can see, the session also looks at the light and dark screenshots. The PR description lists what was run and the results.
2. ✅ **CI on GitHub** (`.github/workflows/ci.yml`): on every PR and every push to `main`, it runs lint, unit tests with coverage and the build, and Playwright on Chromium and WebKit (iPhone). The Playwright report is attached to each run.
3. ✅ **Vercel preview:** Vercel builds a preview deployment for every branch and posts the link on the PR. Today the check is manual (step 5). 🔜 An automated Playwright smoke test against each preview. It needs a Vercel Protection Bypass secret if previews are protected.
4. 🔜 **Second-agent review:** a second Claude session reviews the PR diff (for example with `/code-review`) before merge, and the authoring session fixes or answers each finding.
5. ✅ **Milan plays the preview on his phone:** at least one full game on the PR's Vercel preview link.
6. ✅ **Nothing merges without Milan's yes.** Every merge to `main` deploys to production. Claude sessions open PRs but never merge unless Milan explicitly says so for that PR. 🔜 Branch protection on `main` to require a PR and passing CI.

Known bugs are pinned by `it.fails` tests (section 1, Known issues). They pass while the bug exists. A fix turns them into normal tests.

## 5. Working setup

_Last updated: 2026-12-18._ Short on purpose. Edit it when the setup changes.

- **Milan ↔ Claude Duet:** Milan talks to Claude in the Claude Duet app, in the main chat plus a **"sumthing"** channel for this project. That's where ideas are discussed and work is approved.
- **Claude Duet → Claude Code:** Claude Duet passes feature ideas and approved work to a **Claude Code cloud session** connected to the GitHub repo `Mthakkar326/sumthing`. That session branches, codes, tests (section 4) and opens PRs, then reports back with links.
- **GitHub:** the source of truth. `main` is production. Work happens on `claude/*` branches through PRs. The repo is currently **public**.
- **Vercel:** deploys a preview for every branch and PR, and deploys `main` to production automatically.
- **Merging:** Milan merges, or tells Claude to merge a specific PR.
- **Docs:** `CLAUDE.md` holds the rules and commands for coding sessions. This file holds the project state, changelog, engineering backlog, process and setup.
- **Product backlog and brainstorming are kept in a private doc outside the repo.** The repo is public, so future product plans don't go in it.

