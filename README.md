# Splitwise Lite

Frontend-only expense splitter with a **liquid glass + neubrutalism + skeuomorphism** design.
Data lives in `localStorage`; export/import JSON from the ⋯ menu.

![Home](docs/screenshots/home.png)

## Screens

| Exploded view | Expense book |
| --- | --- |
| ![Exploded view](docs/screenshots/exploded-view.png) | ![Book](docs/screenshots/book.png) |

| Hold to settle | Add expense |
| --- | --- |
| ![Settle](docs/screenshots/settle.png) | ![Add expense](docs/screenshots/add-expense.png) |

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # settlement algorithm (vitest)
npm run build
```

Stack: Vite, React, TypeScript, Zustand (persist), React Router (hash), Framer Motion, Vitest.

## Features

- Split modes: equal, exact amounts, percentages, shares (penny-exact rounding)
- Minimal-transfer settle-up (at most n−1 payments)
- Groups, expense ledger, recorded payments, JSON export/import

## Interactions

Toggle squash · hold to confirm/delete · magnetic buttons · tap pill glide · skeleton handoff ·
button-to-progress · origin-aware menu · search expand · velocity tilt

Plus: silk page transition, glass shatter, book flip, letter portal, exploded view,
jelly scroll, page road, particle scatter and liquid distortion.

## Where things live

- `src/lib/settle.ts` — split modes, balances, minimal transfers (tested in `settle.test.ts`)
- `src/fx/controls.tsx` — the nine key interactions
- `src/fx/scenes.tsx` — silk, shatter, book, letter portal, exploded view, jelly scroll, road
- `src/fx/particles.tsx` — particle scatter
- `src/index.css` — design tokens and the glass / neubrutalist / skeuomorphic surfaces
