# Splitwise Lite

Frontend-only expense splitter. Liquid glass + neubrutalism + skeuomorphism.
Data lives in localStorage; export/import JSON from the ⋯ menu.

    npm install
    npm run dev      # http://localhost:5173
    npm test         # settlement algorithm (vitest)
    npm run build

Stack: Vite, React, TypeScript, Zustand (persist), React Router (hash), Framer Motion, Vitest.

## Where things live
- src/lib/settle.ts      split modes (equal/exact/percent/shares), balances, minimal transfers
- src/fx/controls.tsx    toggle squash, hold-to-confirm, magnetic, pill glide, skeleton handoff,
                         button-to-progress, origin-aware menu, search expand, velocity tilt
- src/fx/scenes.tsx      silk transition, glass shatter, book flip, letter portal, exploded view,
                         jelly scroll, page road, liquid distortion filter
- src/fx/particles.tsx   particle scatter
- src/index.css          design tokens + glass / neubrutalist / skeuomorphic surfaces
