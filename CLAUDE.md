# CLAUDE.md

Guidance for coding sessions working in this repository.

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
  store/gameStore.js       Zustand store: numberCards, targetCard, expression, isSolved, error + setters
  utils/
    shuffleDeck.js         Builds the 56-card deck, draws 6, picks 1 as target → { numberCards, targetCard }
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
```

How the game flows: `GameScreen` calls `shuffleDeck()` on mount and puts the cards in the store. Clicks append to `expression`. Submit runs `validateExpression(expression, numberCards, targetCard)`. On success it sets `isSolved` and shows `SuccessModal`. On failure it sets `error`, which `ErrorToast` shows, and clears the expression. The game rules live in `validateExpression.js` and the deck mix lives in `shuffleDeck.js`. Change those files, not the components, when a rule changes.

## Commands

Node 20 is what the project has been run on.

```bash
npm install        # or: npm ci
npm run dev        # Vite dev server at http://localhost:5000
npm run build      # Production build to dist/
npm run preview    # Serve the built dist/ locally
npm run lint       # ESLint
```

On 2026-12-18, `npm run build` passed. It warns that the main chunk is about 870 kB, mostly mathjs. `npm run lint` already reported 1 error and 1 warning before this file was added: `time` is unused in `SuccessModal.jsx`, and `GameScreen.jsx` has a `useEffect` dependency warning.

## Testing

**The repo has no tests yet and no `test` script.** `jest`, `@testing-library/react` and `@testing-library/jest-dom` are in devDependencies but nothing is configured: no Jest config, no Babel/JSX transform, no jsdom environment. The intended stack (per `.cursor/rules/technical-stack.mdc`) is Jest + React Testing Library. Because the project is Vite and ESM (`"type": "module"`), **Vitest** (`vitest` + `jsdom`) is the simplest way to make those tests run; RTL works unchanged with it. Whichever runner you pick, add a `"test"` script to `package.json` and put tests next to the code (`*.test.js(x)`). The best first targets are `validateExpression.js` and `shuffleDeck.js`, because they are pure functions.

Until tests exist, check a change with `npm run lint`, `npm run build`, and a manual playthrough in `npm run dev`.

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
