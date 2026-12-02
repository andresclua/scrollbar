# Scrollbar 2.0 (Terra reserved names) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rename every class the library generates to Terra's reserved BEM words and ship it as 2.0.0 (local; no push, no publish).

**Architecture:** Track becomes `__overlay` (axis and page via data attributes), thumb becomes `__overlay__item`, dragging state becomes `--second`. The JS, the SCSS partial, the CSS flavor, themes, the Styling panel, the site demos, the skill and the docs all derive from or reference these names; a new guard test enforces the reserved-word list.

**Tech Stack:** unchanged (Dart Sass, Vite, vitest).

**Spec:** `docs/superpowers/specs/2026-12-02-terra-reserved-names-design.md`

## Global Constraints

- Mapping (binding): `__track--y|x|page` -> `__overlay` + `data-scrollbar-axis="y|x"` (+ `data-scrollbar-page` on page-mode tracks); `__thumb` -> `__overlay__item` (child of the overlay); `draggingClass` default `c--scrollbar-a--second`; everything else keeps its name.
- Terra reserved elements: `hd bd ft wrapper item list-item item-left item-right list-group title subtitle content date category author btn link icon badge pill logo media media-wrapper video artwork dash overlay loader ft-items bg-items`. Reserved modifiers: `is-hidden is-active is-scroll is-loading is-loaded fade fade-in fade-out slide-in slide-out second third fourth fifth sixth seventh eighth ninth tenth` (+ form-only `valid error disabled focused required`, not used here). Nesting max 5 levels.
- Cascade outcomes must not change (see spec); every specificity-sensitive test must be re-derived and kept meaningful, not deleted.
- No changes to option names, other `data-scrollbar-*` attribute meanings, or behavior. No compatibility aliases.
- Version `2.0.0`. No `Co-Authored-By` in any commit. Commit locally; no `git push`, no `npm publish`.

## Review Focus

- A selector or JS string still using `track`, `thumb`, `is-dragging`, `--y`, `--x`, `--page` anywhere in code, CSS output, docs, skill, site (grep), or a place where the new overlay/item names are not consistently nested.
- Cascade regressions from the changed specificity: themed rules, rail/thin keyed rules, autohide visibility rules, dragging color, corner inset, page mode (tracks in `<body>`).
- The injected JS base/layout style (positions tracks and thumbs) and `touch-action` on the thumb.
- The renamed-1.0.0-fixture equivalence test is real.
- Skill/docs say 2.x names and handle 1.x installs; migration table present.

## File structure

Library: `src/js/core/Scrollbar.js`, `scss/_blocks.scss`, `scss/_theme-blocks.scss`, `src/scss/style.scss`, `src/types/index.d.ts`. Tests: `tests/*.test.js`, `tests/fixtures/`, `tests/helpers.js`. Site/docs/skill: `src/js/site/**`, `src/scss/site/**`, `src/*.html`, `readme.md`, `CHANGELOG.md`, `skill/**`, `package.json`.

---

### Task 1: Library, SCSS, themes and tests

**Files:** Modify `src/js/core/Scrollbar.js`, `scss/_blocks.scss`, `scss/_theme-blocks.scss`, `scss/_config.scss` (only if it names classes), `src/scss/style.scss`, `src/types/index.d.ts`, all non-site tests under `tests/`; Create `tests/terra-reserved.test.js`, `tests/fixtures/style-2.0.0.css`; Modify/rename the style equivalence test.

**Interfaces:** Produces the DOM contract: track element `<div class="c--scrollbar-a__overlay" data-scrollbar-axis="y|x" [data-scrollbar-page] hidden?>` containing `<div class="c--scrollbar-a__overlay__item" aria-hidden="true">`; state classes on the host: `c--scrollbar-a--is-active`, `c--scrollbar-a--second`; the mixins and `$base-class` keep their names and signatures. Produces `tests/terra-reserved.test.js` exporting nothing (guard only).

- [ ] **Step 1: Write the failing guard and DOM tests.** `tests/terra-reserved.test.js` holds the reserved lists as constants (copied from this plan) and a helper `checkClasses(names)` that parses `<base>(__element)*(--modifier)?` and asserts each element and modifier is reserved and nesting <= 5; apply it to: every class on the DOM a real `new Scrollbar(...)` generates in container mode (both axes), page mode and css mode; every class token found in the compiled CSS of `src/scss/style.scss`, `scss/themes.scss`, and `@use 'index' as sb; @include sb.all; @include sb.themes; @include sb.themes-vars` (regex over selectors for the base class); the default `activeClass` and `draggingClass` values. Add DOM assertions: tracks have `data-scrollbar-axis`, page-mode tracks also `data-scrollbar-page`, the thumb is a child of the overlay with class `__overlay__item`, dragging adds `c--scrollbar-a--second`.
- [ ] **Step 2: Run `npx vitest run tests/terra-reserved.test.js`** — FAIL.
- [ ] **Step 3: Rename in the JS** (`Scrollbar.js`: element creation, injected layout/base styles including positions, `touch-action`, hide rules, queries, `draggingClass` default, comments) and **in SCSS**: nested BEM `&__overlay { &[data-scrollbar-axis='y'] {...} &[data-scrollbar-axis='x'] {...} &[data-scrollbar-page] {...} &__item {...} }`, the `--second` dragging rules, thin/rail keyed rules, autohide rules, corner inset, css-mode untouched, `themes`/`themes-vars` themed rules (dragging and rail variants). Recompute specificity: keep every cascade outcome (rail/thin vs base, themed vs base, dragging vs hover, themed dragging/rail vs themed track, `:root[attr]` vs `:root`); where a selector gained a class-level of specificity, adjust the dependent rules or `:where()` usage consistently, and re-derive the specificity assertions of `tests/scss-themes.test.js` (keep the resolver tests, with the new numbers). Update `src/types/index.d.ts` comments and defaults text.
- [ ] **Step 4: Update every existing test** under `tests/` (non-site) for the new names and re-snapshot: replace the 1.0.0 fixture use with: (a) `tests/fixtures/style-2.0.0.css` (the new compiled `style.scss`, pinning set AND order going forward), and (b) a rename-equivalence test: apply the mapping to `tests/fixtures/style-1.0.0.css` (selector text replacements `__track--y` -> `__overlay[data-scrollbar-axis=y]`, `__track--x` -> `__overlay[data-scrollbar-axis=x]`, `__track--page` -> `__overlay[data-scrollbar-page]`, `__thumb` -> `__overlay__item`, `--is-dragging` -> `--second`) and assert the rule set of the result equals the 2.0 compile modulo the unavoidable structural differences, which the test must enumerate explicitly (document each difference in a comment; the test must still fail if any declaration changes). If exact equality is impossible, compare declarations per (renamed) selector group and list the exceptions.
- [ ] **Step 5: Run `npm test` (focused, then full), `npm run build`**; verify `grep -rnE "__track|__thumb|is-dragging|--page\b" scss src/js/core src/scss/style.scss` shows no stale names (except documented comments). Commit `feat!: rename generated classes to terra reserved names`.

---

### Task 2: Site, skill, docs and release 2.0.0

**Files:** Modify `src/js/site/**` (styling panel catalogue and tests, examples that style or query `.c--scrollbar-a__track`/`__thumb`, install guide), `src/scss/site/**` (anything targeting the old names), `src/*.html`, `skill/**` (SKILL.md, references, drift tests), `readme.md`, `CHANGELOG.md`, `package.json`/lockfile version, `tests/site/**`, `tests/install-guides.test.js`, `tests/skill-drift.test.js`, `tests/consumer.test.js`.

**Interfaces:** Consumes the Task 1 DOM/CSS contract. Produces: `package.json` version `2.0.0`; `CHANGELOG.md` `## [2.0.0] - 2026-12-02` with a BREAKING section and a migration table (1.x -> 2.0 names); a readme "Migrating from 1.x" section; a skill that targets 2.x names, checks the installed version and, when it finds 1.x, says the class names differ and offers to upgrade or to use the 1.x names (documented in `skill/references/migration.md`, linked from SKILL.md and covered by the drift tests); `tests/terra-reserved.test.js` extended (or a second test) to scan the docs/skill code blocks and site SCSS/JS for stale 1.x names (allowlist: CHANGELOG migration table and `migration.md`, clearly marked).

- [ ] **Step 1: Write failing tests:** a stale-names test (grep-like over `readme.md`, `skill/**`, `src/js/site/**`, `src/scss/site/**`, `src/*.html`) that fails while `__track`, `__thumb`, `is-dragging` or `--y|--x|--page` class forms remain outside the allowlist; skill drift test additions (`migration.md` exists, is linked, mentions every old->new pair; the SKILL.md instruction to check the installed version); consumer test assertions for `version === '2.0.0'` and the skill file set; Styling panel tests updated to new names (block sources, minimum blocks).
- [ ] **Step 2: Run the focused tests** — FAIL.
- [ ] **Step 3: Update everything:** site code and SCSS (including any example demo CSS that targets the scrollbar parts), the panel catalogue (generated from the mixins: rebuild and fix tests), install guides (`install.md` blocks and the readme copies must stay verbatim-equal; the minimum blocks come from the panel output), skill references (`scss-blocks.md` counts from `buildBlocks()`, `pitfalls.md`, `themes.md`, `integration.md`, SKILL.md with the version check), readme sections, CHANGELOG 2.0.0 and migration table, version bump (package.json and lockfile version fields only).
- [ ] **Step 4: Verify:** `rm -rf dist && npm test` (all green, no warnings), `npm run build`, `npm run build:site`, `npm pack --dry-run` (same file set), the real consumer check from the packed tarball in a scratch Vite project using the new names (compile the SCSS partial, instantiate the class in jsdom or a real browser and print the generated class names), and a browser pass on the built site (chrome-devtools MCP, your own port) over the home, examples (at least gallery, themes, table, chat, drawer, page scrollbar) and API pages confirming bars render, drag works (the `--second` state shows), no console errors. Commit `feat!: terra reserved names across the site, skill and docs` and `chore: release prep for 2.0.0`.
