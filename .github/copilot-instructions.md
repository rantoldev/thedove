<!-- .github/copilot-instructions.md - project-specific guidance for AI coding agents -->
# The Dove — AI coding assistant quick instructions

This is a small Vue 3 single-page application built with Vite. The playable game lives under `src/components/GameView.vue` and is an HTML5 canvas-driven experience. Keep guidance below tight and actionable so contributors (and AI agents) can be productive quickly.

High-level architecture
- Entry: `src/main.js` mounts `App.vue`.
- Router: `src/router/index.js` currently exposes a single route (`/`) that renders `GameView.vue`.
- Game: `src/components/GameView.vue` contains the bulk of game logic (render, update loop, input handling, asset preloads). Treat this file as the single source of truth for gameplay behavior.
- Assets: images live under `src/assets/` and are loaded via Image() in `GameView.vue`.

Build / run commands (use these exactly)
- npm install
- npm run dev        # start Vite dev server with HMR
- npm run build      # produce production build in `dist/`
- npm run preview    # serve the production build locally

Project-specific conventions and patterns
- Single-file component contains full game loop: initialization (onMounted), a single `requestAnimationFrame` loop, `update()` and `render()` functions. Prefer minimal, local changes to the loop to avoid regressions.
- Input handling: key state is stored in a `keys` object; `keydown` and `keyup` handlers set booleans. Support both Arrow keys and WASD.
- Physics & globals: `GameView.vue` defines many module-scoped variables (e.g., `envelopes`, `obstacles`, `fallingLetters`, `score`) instead of a Vue reactive store. When changing state, prefer returning to the existing pattern rather than migrating to Vuex/Pinia for small fixes.
- Canvas sizing: canvas is resized in `onMounted` using `window.innerWidth/innerHeight`; ensure any resize logic keeps the dove coordinates clamped (the file already contains clamp logic).
- Asset loading: images are loaded with `new Image()` and onload flags (`doveReady`, `pillReady`) are used to decide fallback rendering. Keep this pattern for simple assets.

Testing, debugging, and common edits
- Hot-reload works via `npm run dev` (Vite). Open the browser console and the Vue Devtools extension for state inspection.
- To debug the game loop, add console.log in `loop()`, `update()`, or `render()`; prefer temporary toggles instead of persistent logging to avoid performance impact.
- If changing physics (GRAVITY, speeds), update values at top of `GameView.vue` and validate in dev, watching performance and collision behavior.

Integration points and external deps
- Project is intentionally minimal: dependencies are `vue`, `vite`, and `@vitejs/plugin-vue` plus `vite-plugin-vue-devtools`.
- There are no backend calls or external APIs; all gameplay is client-side and deterministic based on random seeds inside `GameView.vue`.

Examples & quick references (from code)
- Start the game: `startGame()` sets `started.value = true` and calls `loop()`.
- Collision detection: in `update()` envelopes and obstacles compute distance to `dove` and set `env.collected` or `gameOver.value` accordingly.
- Restart: `restartGame()` cancels animation frame, resets arrays/flags, and restarts the loop.

When to ask for help
- If you need to add cross-component state (multiple views sharing score/achievements), ask before converting module-scoped vars to a global store.
- If you want to add new build steps (CI, tests, E2E), request the preferred tooling—this repo currently has none.

Files worth reading before edits
- `src/components/GameView.vue` — main game logic (render/update/input)
- `src/main.js` and `src/App.vue` — bootstrapping
- `package.json` — scripts and Node engine requirement (Node 20+ recommended)

Keep edits small and run Vite dev server to validate in-browser behavior.

If anything here is out-of-date, tell me which file changed and I'll update these instructions.
