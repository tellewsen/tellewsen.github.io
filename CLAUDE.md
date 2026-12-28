# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
pnpm dev          # Start dev server
pnpm build        # Build static site to /build
pnpm preview      # Preview production build
pnpm check        # Run svelte-check (TypeScript + Svelte type checking)
pnpm run deploy   # verify + build, then publish /build to GitHub Pages via gh-pages
pnpm test          # Run the test suite once
pnpm test:watch    # Run tests in watch mode
pnpm format        # Format everything with prettier
pnpm lint          # Check formatting (prettier --check)
pnpm verify        # lint + check + test
```

**Deploying:** use `pnpm run deploy`, not `pnpm deploy`: the
latter is pnpm's own workspace command and fails with
`ERR_PNPM_NOTHING_TO_DEPLOY`. It runs `pnpm verify` and `pnpm build` before
publishing, and stops if either fails. Nothing else enforces formatting (no
pre-commit hook, no CI), so run `pnpm format` before committing or deploy
will refuse. Deploy only after the latest commit is pushed.

Test suite: Vitest, covering the pure logic in src/lib/ (tenk, cube, sun,
fractran, terminal, tools, dice, algos) plus component tests for the terminal,
the pages under /algos (`src/routes/algos/algos.test.ts`) and
every page under /utils except qr and bmi (canvas only). The small tool pages
share `src/routes/utils/tools.test.ts`; the yatzy page test mocks the WASM
engine. No tests exist yet for the home page, the posts or the nav.

## Architecture

This is a **SvelteKit static site** (adapter-static) deployed to GitHub Pages at a custom domain. The entire site prerenders to static HTML.

### Routing & pages

- `src/routes/+layout.svelte` — top-level layout with `<Nav>` and the page
- `src/routes/+page.svelte` — home page. Its terminal is `src/lib/terminal/`:
  `commands.ts` is the command table (pure: input in, `Output` data out) and
  `Terminal.svelte` renders it. `output.ts` holds the `Output` types and line
  builders, `profile.ts` the opening profile, `sunCommand.ts` the `sun`
  command. A command throws `UsageError` to have its usage line printed, and
  declares `complete` to offer Tab completions; `ALIASES` maps `cd` to `open`.
  Heavy imports (qrcode, the fnr tables) are loaded only when a command needs them. `easterEggs.ts` holds hidden commands, kept out of
  `help` and tab completion on purpose. `+page.server.ts` inlines the post list.
- `src/routes/posts/` — blog section. Posts live in the `(post)` route group, whose
  `+layout.svelte` draws the title, date and `<article>` frame; `src/lib/posts.ts`
  auto-discovers them
- `src/routes/utils/` — small browser-based utility tools (b64, bmi, cidr, fnr, jwt, qr, uuid).
  The index and the terminal both list `src/lib/utils.ts`, so add new utilities
  there. Their logic is in `src/lib/tools/` (pure, shared with the terminal);
  pages only hold UI state. Every page under /utils wraps its content in
  `src/lib/UtilPage.svelte` (tab title, section label), which also turns on the
  shared `.util-page` rules in `app.css` (`.intro`, `.hint`, `.error`, `.card`
  spacing, `summary`, `.rules-list`). Those sit in `:where()`, so a page's
  scoped styles override them
- `src/routes/utils/yatzy/` — optimal-play Yatzy solver. Vendored (copied, not shared via package) from `optimal-yatzy/gui/src/` — pure game-state/match logic plus a WASM build of the C++ solver engine, baked with a pre-solved DP table. Solo mode only. The page asks the engine through `src/lib/latestOnly.ts`, so queries never overlap and an answer for dice that have since changed is dropped. Dice and move buttons (`src/lib/dice/`) are shared with tenk. Re-copy `src/lib/yatzy/` manually if the source engine or logic changes; there's no automated sync.
- `src/routes/utils/tenk/` — optimal-play "10,000" (Terning 10 000 / Cows)
  solver. Unlike yatzy, this is a native TypeScript port (see
  `src/lib/tenk/`) solved live in-browser — no WASM/precompute, since the
  state space is small enough to solve in milliseconds. Ported from
  `tenk-solver` (sibling repo); if its Go rules ever change, this needs
  manual re-porting, same as yatzy's vendoring note above.
- `src/routes/utils/cube/` — Rubik's cube (3x3) solver: paint a CSS-3D cube
  (`src/lib/cube/Cube3D.svelte`), solve with a native TypeScript port of
  Kociemba's two-phase algorithm running in a Web Worker
  (`solver.worker.ts`, tables built on load in ~0.6s). `src/lib/cube/` is
  layered so shape mods (e.g. the Mastermorphix) only need a new input
  layer. `solveSession.svelte.ts` (solver lifecycle, request in flight,
  solution being stepped through), `SolvePanel.svelte`, `ViewControls.svelte`
  and `dragRotate.ts` are the page plumbing shared with the Mastermorphix.
  `cubie.ts` models the mechanism (incl. center orientation `ct`,
  used only with the solver's `centers` option), `facelet.ts` is the 3x3 sticker layer,
  `coord.ts` + `solver.ts` are the search. `cubie.test.ts` checks the move
  tables against an independent geometric sticker-rotation model.
- `src/routes/utils/mastermorphix/` — Mastermorphix solver, the first shape
  mod on the `src/lib/cube/` layers. `geometry.ts` gives each slot's
  position and each piece's rigid rotation; `morphix.ts` builds piece shapes
  as 3x3 cells clipped by a tetrahedron and compares positions by _look_
  (`slotLook`), since identical-looking pieces (same-colour side pieces,
  triangle twists) can't be told apart. `checkMorphix` turns an entered look
  into reachable 3x3 candidates; `solver.ts` with `centers: true` also solves
  center orientation (the 2-colour "edges" on the puzzle are 3x3 centers).
  Entry is by picking from `slotOptions` thumbnails (`Morphix3D` with
  `only`). Positions go to the worker by `postMessage`, so both pages keep
  them in `$state.raw`: a deep `$state` proxy can't be cloned. UI text uses puzzle-holder names: tip,
  face center, edge (2-colour), side piece (1-colour) — see `KIND_NAMES`.
- `src/routes/utils/sun/` — sun path through the day and year (daily circles,
  the yearly helix, the analemma) for a chosen latitude/longitude, with the
  full derivation on the page. `src/lib/sun/sun.ts` is the pure model (Kepler
  orbit + tilt + horizon rotation; its `§n` comments match the sections in
  `Derivation.svelte`). Maths is rendered with KaTeX (`src/lib/Tex.svelte`) at
  prerender time. `SkyDome.svelte` is a hand-rolled canvas 3D view; the charts
  are plain SVG, with their axis and date maths in `chart.ts`. `horizons.test.ts` checks the model against
  `horizons.fixture.json`, sun positions fetched once from the JPL Horizons
  API (query recorded in the file); the page's §8 quotes the measured errors,
  so update both if the model changes.
- `src/routes/utils/fractran/` — FRACTRAN interpreter. `src/lib/fractran/fractran.ts`
  keeps the state as prime-exponent registers (a step is integer compares, no
  BigInt maths); fractions are reduced to lowest terms on parse. Output follows
  PRIMEGAME's convention: a state that is exactly p^k for the output prime
  emits k. With a print-flag prime set, every state containing it emits the
  output register instead. Text mode reads each output as a Unicode code point. `messageProgram`
  generates the text preset; it needs distinct characters because a state 2^c
  always continues the same way.
- `src/routes/algos/` — techniques for solving a kind of problem, one idea per
  page, each with a made-up example, a demo and the code. Not puzzle
  solutions: the Advent of Code days a technique came from (sibling repo
  `adventofcode`) appear only as "seen in" links. `src/lib/algos.ts` is the
  registry (title, summary, tags, `seenIn`) that the index, the terminal and
  the `(algo)` group layout read, so add new pages there; the layout draws the
  title, summary and "seen in" list, and a page holds the text and its demo.
  Tags come from the fixed `TAGS` list, which also sets their order and the
  filter buttons on the index; `seenIn` is sorted oldest first on export.
  An example model built on a technique (`yeast.ts`, `robot.ts`, `terrain.ts`,
  `shuffle.ts`, `moss.ts`, `receipt.ts`, `dicehands.ts`) sits beside it, and examples must be made up, never a
  puzzle's own text or sample input.
  The code is in `src/lib/algos/` (pure, tested). A page shows it with
  `import code from '#lib/algos/x.ts?highlight'` and `{@html code}`: the
  `highlight` plugin in `vite.config.ts` runs Shiki at build time, so the code
  shown is the code the demo runs and no highlighter is shipped.
- `src/routes/about/` — empty directory (about page not yet created)

### Blog post pattern

Each post lives in `src/routes/posts/(post)/YYYYMMDD/` and is served at
`/posts/YYYYMMDD`:

- `+page.js` — exports a `load()` that returns `{ metadata: { title, date, summary? } }` (date as ISO string). This is how the post index discovers and sorts posts.
- `+page.svelte` — the body only: no script, no `<article>`, no heading.
  `(post)/+layout.svelte` reads the metadata from `page.data` and renders the
  title, the `Timestamp` and the tab title around it.

`loadPosts` in `src/lib/posts.ts` (used by the post index and the home page terminal) uses `import.meta.glob` to discover all posts dynamically and sorts them by date descending.

### Shared components (`src/lib/`)

- `Nav.svelte` — site navigation bar
- `Timestamp.svelte` — shows an ISO date in the reader's locale and time zone
- `Tex.svelte` — KaTeX maths, inline or display (`d`); the page or layout imports `katex/dist/katex.min.css`
- `FnrGenerator.svelte` — Norwegian FNR (personnummer) generator widget, used by the `/utils/fnr` page
- `UtilPage.svelte` — shell for every page under `/utils`

Components are Svelte 5 runes throughout (`$props`, `$state`, `$derived`,
callback props such as `onpick` instead of dispatched events). Prefer
`$derived` to an `$effect` that copies state.

### Static assets

- `static/favicon.svg`
- `static/CNAME` — custom domain config for GitHub Pages

### Key config

- `vite.config.ts` — SvelteKit 3 has no `svelte.config.js`; its options go to
  `sveltekit({...})` here: `adapter-static`, renames `_app` to `internal`
  (avoids GitHub Pages Jekyll processing), base path is `''` for custom domain
- `#lib` (not `$lib`, removed in Kit 3) is a `package.json` `imports` alias for
  `src/lib`. TypeScript doesn't add extensions to `#` imports, so write them
  in full: `'#lib/tenk/state.ts'`, `'#lib/Nav.svelte'`.
- `tsconfig.json` extends `$app/tsconfig` and excludes `worker.js` (the
  standalone Cloudflare Worker) and the generated Emscripten glue
  `src/lib/yatzy/wasm/yatzy_engine.js` (typed by its `.d.ts`).
- TypeScript is held at 6.x: SvelteKit 3 and svelte-check use the JS compiler
  API, which TypeScript 7 (the native port) no longer has.
- Prettier: tabs, single quotes, no trailing commas
