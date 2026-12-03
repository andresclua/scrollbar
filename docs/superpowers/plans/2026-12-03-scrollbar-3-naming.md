# Scrollbar 3.0 (library's own class names) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Terra-shaped 2.0 class names with the library's own `scrollbar*` names, ordinal variants and `is-` states, and ship it as 3.0.0 (local; no push, no publish).

**Architecture:** The markup owns `scrollbar` and `scrollbar__content`; the library builds `scrollbar__wrapper scrollbar__wrapper--y|x[--page]` with a `scrollbar__item` child, and toggles `scrollbar--is-scrolling`, `scrollbar--is-active`, `scrollbar--secondary|tertiary` on the host (on `<body>` in page mode, without the block). Class names are fixed (no `baseClass`/`activeClass`/`draggingClass`); the SCSS partial, `style.css`, themes, the Styling panel, the site, the skill and the docs derive from or reference them. A guard test pins the exact set of generated names.

**Tech Stack:** unchanged (vanilla JS, Dart Sass, Vite, vitest, jsdom).

**Spec:** `docs/superpowers/specs/2026-12-03-scrollbar-3-naming-design.md` (prototype: https://claude.ai/artifact/TKfNMz8ka69c6y5zL51FBF)

## Global Constraints

- Name map (binding): `c--scrollbar-a` → `scrollbar`; `c--scrollbar-a__content` → `scrollbar__content`; `c--scrollbar-a__overlay` → `scrollbar__wrapper`; `[data-scrollbar-axis="y|x"]` → `scrollbar__wrapper--y|--x`; `[data-scrollbar-page]` (on tracks) → `scrollbar__wrapper--page` (plus the axis modifier); `c--scrollbar-a__overlay__item` → `scrollbar__item`; `c--scrollbar-a--is-active` (scrolling) → `scrollbar--is-scrolling`; `c--scrollbar-a--second` (dragging) → `scrollbar--is-active`; `[data-scrollbar-style="thin|rail"]` → `scrollbar--secondary|--tertiary`; `primary` = no modifier.
- Option `style`: `'primary' | 'secondary' | 'tertiary'`, default `'primary'`. css mode: `secondary` → `scrollbar-width: thin`, others `auto`. Theme data `style` values: `pill`→`primary`, `thin`→`secondary`, `rail`→`tertiary`.
- Removed: options `baseClass`, `activeClass`, `draggingClass`; SCSS `$base-class`; attributes `data-scrollbar-axis`, `data-scrollbar-page` (on tracks), `data-scrollbar-style`. No aliases.
- Kept: `data-scrollbar-autohide`, `-both`, `-css`, `-disabled`, `-theme`, `-layout`, `-base` (style markers keep their attribute; their value becomes a fixed token, e.g. `scrollbar`).
- New instance marker replacing `data-scrollbar-style` for "an instance is active": attribute `data-scrollbar-init` on the host, same lifecycle `data-scrollbar-style` has today (set on init/enable, removed on disable/destroy/inert).
- SCSS variables: `$scrollbar-width`, `$scrollbar-radius`, `$scrollbar-thumb`, `$scrollbar-thumb-hover`, `$scrollbar-track`, `$scrollbar-track-rail`, `$scrollbar-theme`. Mixins: `sb.thin` → `sb.secondary`, `sb.rail` → `sb.tertiary` (same `$fixed` arg); others keep their names.
- Page mode: `<body>` gets only modifiers, never `scrollbar`; rules for secondary/tertiary/autohide/themes key on the modifier (`.scrollbar--secondary > .scrollbar__wrapper--y`).
- Cascade outcomes of 2.0 must not change (themes over base, secondary/tertiary over base, dragging over hover, autohide hide/restore, corner inset, page tracks).
- Version `3.0.0`; CHANGELOG 3.0.0 also records the unreleased `edbed76` fix; no 2.0.1.
- No `Co-Authored-By` (or any attribution trailer) in commits. Commit locally only; no `git push`, no `npm publish`.

## Review Focus

- Specificity drop: `.c--scrollbar-a__overlay[data-scrollbar-axis='y']` was (0,2,0), `.scrollbar__wrapper--y` is (0,1,0). A themed, secondary/tertiary or project rule that used to tie or lose can now win or lose differently — every cascade pair in `tests/scss-themes.test.js` and the injected-vs-partial order must be re-derived, not just renamed.
- Page mode: `<body>` must never get `scrollbar` (layout `overflow:hidden; display:flex` would hit the page); secondary/tertiary/autohide/themes must still apply to page tracks.
- Native bar visibility in every state: uninstantiated, disabled, destroyed, inert touch instance, css mode, nested containers — after `data-scrollbar-style` is gone.
- `scrollbar--is-active` meaning flip: no leftover code or doc uses `--is-active` for "scrolling" (site demos, auto-hide logic, skill text).
- A project `.scrollbar` that is not ours: only the zero-specificity `:where()` layout may touch it (documented limitation); no other injected rule may match `.scrollbar` alone.

Each line above gets its test in the task that owns the code (Task 1 for DOM/markers, Task 2 for cascade).

## File structure

Library: `src/js/core/Scrollbar.js`, `src/js/core/defaults.js`, `src/types/index.d.ts`, `scss/_config.scss`, `scss/_blocks.scss`, `scss/_theme-blocks.scss`, `scss/_theme-data.scss`, `src/scss/style.scss`. Tests: `tests/*.test.js`, `tests/helpers*.js`, `tests/fixtures/`. Site/docs/skill: `src/js/site/**`, `src/scss/site/**`, `src/*.html`, `readme.md`, `CHANGELOG.md`, `skill/**`, `package.json` + lockfile.

---

### Task 1: JS core, types and DOM tests

**Files:** Modify `src/js/core/Scrollbar.js`, `src/js/core/defaults.js`, `src/types/index.d.ts`, `tests/helpers.js`, the DOM/behaviour tests (`native`, `simulated`, `interaction`, `page`, `hooks`, `layout`, `hide-scope`, `css-mode`, `robustness`, `inline-vars`, `smoke`); Create `tests/class-names.test.js`; Delete `tests/terra-reserved.test.js`.

**Interfaces:**
- Produces the DOM contract: host (markup) `.scrollbar` with `.scrollbar__content`; per axis `<div class="scrollbar__wrapper scrollbar__wrapper--y|x[ scrollbar__wrapper--page]" [hidden]>` containing `<div class="scrollbar__item" aria-hidden="true">`; host classes `scrollbar--is-scrolling` (while scrolling, removed `autoHideDelay` ms later), `scrollbar--is-active` (while dragging), `scrollbar--secondary|--tertiary` (from `style`); host attribute `data-scrollbar-init` while an instance is active. Page mode: same classes and attributes on `document.body`, tracks appended to body.
- Produces a module-local `const CLASS_NAMES` in `tests/class-names.test.js` (Task 2 extends the same file): the exact allowed set `scrollbar, scrollbar__content, scrollbar__wrapper, scrollbar__wrapper--y, scrollbar__wrapper--x, scrollbar__wrapper--page, scrollbar__item, scrollbar--is-scrolling, scrollbar--is-active, scrollbar--secondary, scrollbar--tertiary`.
- `update({ style })` swaps the variant modifier; `destroy()`/disable remove every library class and `data-scrollbar-init`, never `scrollbar` or `scrollbar__content` (markup-owned).

- [ ] **Step 1: Write `tests/class-names.test.js`** (DOM part): `it('container mode generates only allowed names')` — instantiate on a fixture `.scrollbar > .scrollbar__content` with `axis: 'both'`, `style: 'secondary'`, simulate scroll and a drag (use `tests/helpers.js` mocks), collect every class token in the subtree, assert each is in the set and none starts with `c--`; same for page mode (assert `document.body.classList.contains('scrollbar') === false`) and css mode. `it('style maps to modifiers')`: `primary` → no variant class, `secondary` → `scrollbar--secondary`, `tertiary` → `scrollbar--tertiary`, `update({style:'tertiary'})` swaps. `it('states')`: scroll → `scrollbar--is-scrolling` then removed after `autoHideDelay`; pointerdown on `.scrollbar__item` → `scrollbar--is-active`, pointerup removes it. `it('marker lifecycle')`: `data-scrollbar-init` present after init, absent after `disable()`, back after `enable()`, absent after `destroy()`; `scrollbar` class still on the host after destroy. `it('rejects removed options silently')`: passing `baseClass` has no effect on generated names. `it('missing content throws')`: no `.scrollbar__content` → throws `Scrollbar: missing .scrollbar__content`.
- [ ] **Step 2: Run** `npx vitest run tests/class-names.test.js` — FAIL (old names).
- [ ] **Step 3: Implement in `Scrollbar.js`/`defaults.js`:** drop the three class options; `style` default `'primary'`; build tracks/items with the new classes; state and variant classes as above; replace every `data-scrollbar-style` use with `data-scrollbar-init` (presence only); css-mode `scrollbarWidth = style === 'secondary' ? 'thin' : 'auto'`; injected layout style `:where(.scrollbar){…}` / `:where(.scrollbar__content){…}`; injected base style keyed on `.scrollbar[data-scrollbar-init]:not([data-scrollbar-css]) > .scrollbar__content` for native hiding and on `.scrollbar__wrapper`, `.scrollbar__wrapper--y|--x|--page`, `.scrollbar__item` for positions (drop the `:where([data-scrollbar-axis])` tie from `edbed76`: the block is now the library's own; keep the zero-specificity intent where it existed); `[data-scrollbar-both] > .scrollbar__wrapper--y|--x` corner inset; `data-scrollbar-layout`/`-base` style markers get the fixed value `scrollbar`. Types: `style?: 'primary' | 'secondary' | 'tertiary'`, remove the three options, update comments.
- [ ] **Step 4: Update the existing DOM/behaviour tests** listed under Files to the new names and marker (no test deleted; each keeps its assertion with the new names). Add to `hide-scope.test.js`: native bar stays visible for uninstantiated, disabled, destroyed and inert-touch containers and nested containers (keyed on `data-scrollbar-init`). Add to `page.test.js`: body never gets `scrollbar`; body gets `scrollbar--secondary` with `style:'secondary'`.
- [ ] **Step 5: Run** `npx vitest run tests/class-names.test.js tests/native.test.js tests/simulated.test.js tests/interaction.test.js tests/page.test.js tests/hooks.test.js tests/layout.test.js tests/hide-scope.test.js tests/css-mode.test.js tests/robustness.test.js tests/inline-vars.test.js tests/smoke.test.js` — PASS. (CSS/SCSS/site tests are Task 2–3.)
- [ ] **Step 6: Commit** `git commit -m "feat!: library's own class names in the JS core"` (no trailer).

---

### Task 2: SCSS partial, style.css, themes and CSS tests

**Files:** Modify `scss/_config.scss`, `scss/_blocks.scss`, `scss/_theme-blocks.scss`, `scss/_theme-data.scss`, `src/scss/style.scss`, `tests/helpers-css.js`, `tests/style-equivalence.test.js`, `tests/scss-partial.test.js`, `tests/scss-themes.test.js`, `tests/style-css.test.js`, `tests/class-names.test.js`; Create `tests/fixtures/style-3.0.0.css`.

**Interfaces:**
- Consumes Task 1's DOM contract.
- Produces mixins `base`, `secondary($fixed: false)`, `tertiary($fixed: false)`, `autohide`, `reduced-motion`, `css-mode`, `all($fixed: false)`, `themes`, `themes-vars`; variables listed in Global Constraints; `$scrollbar-theme` with the same error message shape (`Unknown $scrollbar-theme "…". Available: …`).
- Produces `renameFromV2(css: string): string` in `tests/helpers-css.js` (2.0 → 3.0 selector mapping, applied in this order: `__overlay__item`→`scrollbar__item`; `__overlay[data-scrollbar-axis=y|x]` (and quoted forms) → `scrollbar__wrapper--y|x`; `__overlay[data-scrollbar-page]` → `scrollbar__wrapper--page`; `__overlay` → `scrollbar__wrapper`; `--is-active` → `--is-scrolling`; `--second` → `--is-active`; `[data-scrollbar-style=thin|rail]` (and quoted) → `.scrollbar--secondary|--tertiary`; `.c--scrollbar-a` → `.scrollbar`). `renameFromV1` stays for history.

- [ ] **Step 1: Write failing tests:** in `class-names.test.js` add `it('compiled CSS uses only allowed names')` over every class token in the compile of `src/scss/style.scss`, `scss/themes.scss`, and `@use 'index' as sb; @include sb.all; @include sb.themes; @include sb.themes-vars;`. In `style-equivalence.test.js`: pin to `style-3.0.0.css` (set and order) and add `describe('rename equivalence: 3.0 compile == 2.0.0 fixture with the names mapped')` using `renameFromV2`, with its own `STRUCTURAL_DIFFERENCES` list (each entry commented with what differs and why) and the declaration-mutation guard. In `scss-themes.test.js`: re-derive every specificity/cascade-pair assertion for the new selectors (keep each pair, update numbers, add the page-mode pair `.scrollbar--secondary > .scrollbar__wrapper--y` beats base on body). `scss-partial.test.js`: `$scrollbar-*` overrides, `sb.secondary`/`sb.tertiary` exist, `sb.thin`/`sb.rail` do not, `$base-class` gone.
- [ ] **Step 2: Run** `npx vitest run tests/class-names.test.js tests/style-equivalence.test.js tests/scss-partial.test.js tests/scss-themes.test.js tests/style-css.test.js` — FAIL.
- [ ] **Step 3: Implement the SCSS** (nested BEM: `.scrollbar { &__wrapper { &--y {…} &--x {…} &--page {…} } &__item {…} &--is-active {…} &--secondary {…} &--tertiary {…} }`, with the page-mode-safe form for host-modifier rules: `.scrollbar--secondary > .scrollbar__wrapper--y`), keep `@block`/`@end` markers and block titles the Styling panel reads (rename `thin`/`rail` blocks to `secondary`/`tertiary` with titles "Secondary"/"Tertiary"); theme data `style` values renamed; generate `tests/fixtures/style-3.0.0.css` from the final compile.
- [ ] **Step 4: Run** the focused tests, then `rm -rf dist && npm test` — only site/skill/docs tests may still fail (Task 3); `npm run build` passes; `grep -rnE "c--scrollbar-a|__overlay|data-scrollbar-(axis|page|style)|base-class|--second\b" scss src/js/core src/scss/style.scss src/types` returns nothing.
- [ ] **Step 5: Commit** `git commit -m "feat!: library's own class names in the SCSS partial and themes"`.

---

### Task 3: Site, skill, docs and release 3.0.0

**Files:** Modify `src/js/site/**`, `src/scss/site/**`, `src/*.html`, `skill/SKILL.md`, `skill/references/*.md`, `readme.md`, `CHANGELOG.md`, `package.json`, `package-lock.json` (version fields only), `tests/site/**`, `tests/stale-names.test.js`, `tests/skill-drift.test.js`, `tests/install-guides.test.js`, `tests/consumer.test.js`, `tests/docs-facts.test.js`.

**Interfaces:**
- Consumes Tasks 1–2 (DOM contract, mixins, variables).
- Produces: version `3.0.0`; `CHANGELOG.md` `## [3.0.0] - 2026-12-03` with BREAKING, a `### Migration` table 2.0 → 3.0 and 1.x → 3.0, the `--is-active` meaning-flip warning, and the `edbed76` fix under Fixed; readme sections: markup with `scrollbar`/`scrollbar__content`, "Using it in a Terra project" (sibling `c--scrollbar-a`, a `_c--scrollbar-a.scss` example, the `flexible.mjs` line `return ['content', 'table', 'slider', 'scrollbar'];`), "Migrating to 3.0", a known limitation for a foreign `.scrollbar` class; `skill/references/migration.md` covering 1.x and 2.x installs; SKILL.md version check now detects 1.x and 2.x names.

- [ ] **Step 1: Write failing tests:** `stale-names.test.js` scans `readme.md`, `skill/**`, `src/js/site/**`, `src/scss/site/**`, `src/*.html` for 2.0 names (`c--scrollbar-a__`, `c--scrollbar-a--`, `data-scrollbar-axis`, `data-scrollbar-page`, `data-scrollbar-style`, `baseClass`, `activeClass`, `draggingClass`, `sb.thin`, `sb.rail`, `$base-class`, `style: 'thin'|'rail'|'pill'`) and the existing 1.x forms, allowlist = `skill/references/migration.md`, readme "## Migrating to 3.0" section, CHANGELOG `### Migration` subsections. Note: the site's own `c--*` classes (e.g. `c--hero-a`) are not the library's and must not trip the scan — match only `c--scrollbar-a`. `skill-drift.test.js`: migration.md lists every 2.0→3.0 pair and the `--is-active` warning; SKILL.md mentions the version check and `flexible.mjs`. `consumer.test.js`: `version === '3.0.0'`. `docs-facts.test.js`/`install-guides.test.js`: install blocks use the new names and stay verbatim-equal between `install.md` and readme. Styling panel tests (`tests/site/styling.test.js`, `themes-data.test.js`): block ids `secondary`/`tertiary`, minimum blocks.
- [ ] **Step 2: Run** those tests — FAIL.
- [ ] **Step 3: Update** site JS/SCSS/HTML (examples that set `style`, query or style scrollbar parts, the playground code generator, page-scrollbar demo, Styling panel catalogue), skill references (`options.md` without the three options and with the new `style`; `scss-blocks.md` counts regenerated from `buildBlocks()`; `install.md`; `integration.md`; `pitfalls.md`; `themes.md`; rewrite the specificity paragraphs with the new numbers), readme, CHANGELOG, version bump.
- [ ] **Step 4: Verify:** `rm -rf dist && npm test` all green, no warnings; `npm run build`; `npm run build:site`; `npm pack --dry-run` (same file set as 2.0.0); consumer check from the packed tarball in a scratch Vite project (compile the SCSS partial with `$scrollbar-theme: neon`, instantiate in jsdom, print generated class names = the allowed set); lint a sample `_c--scrollbar-a.scss` with punky's `stylelint-terra` plus `'scrollbar'` in a scratch copy of `flexible.mjs` → 0 problems; browser pass on the built site (chrome-devtools MCP, own port): home, examples (gallery, themes, table, chat, drawer, page scrollbar), API — bars render, drag shows `scrollbar--is-active`, no console errors.
- [ ] **Step 5: Commit** `git commit -m "feat!: library's own class names across the site, skill and docs"` then `git commit -m "chore: release prep for 3.0.0"`.
