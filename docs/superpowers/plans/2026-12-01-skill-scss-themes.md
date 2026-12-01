# Scrollbar 1.1 (SCSS partial, themes, install guides, body example, Claude skill) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship `@andresclua/scrollbar` 1.1.0: a published SCSS partial with mixins and themes, install guides for CSS/SCSS, a "Styling" panel and a "Page scrollbar" example on the site, and a Claude Code skill (in the package and downloadable from the site).

**Architecture:** One visual source of truth: `scss/_blocks.scss` mixins emit nested BEM SCSS. The CSS flavor (`src/scss/style.scss`) calls the same mixins passing `var(--scrollbar-*)` as values. Themes live in `scss/_themes.scss` and are used at compile time (`with ($theme: neon)`) or at runtime through `data-scrollbar-theme` rules with literal values; `dist/themes.css` is the same data with CSS variables. The site reads blocks and themes from a Node-side builder so what it shows is what the mixins emit. The skill is plain files in `skill/`, tested against `defaults.js`, `_blocks.scss` and `_themes.scss`.

**Tech Stack:** Dart Sass (modern API), Vite 5 (lib + site), vitest, `fflate` (site devDependency only). No runtime dependencies. No changes to `src/js/core/`.

**Spec:** `docs/superpowers/specs/2026-12-01-skill-scss-themes-design.md`

## Global Constraints

- 1.1.0 is additive: no change to the JS API, defaults or `src/js/core/`. Compiled `dist/style.css` must stay equivalent to 1.0.0 (same set of selector + declaration rules).
- Commits are authored by Andrés and carry NO `Co-Authored-By` trailer. Commit locally only: no `git push`, no `npm publish`.
- SCSS is nested BEM on `.c--scrollbar-a` (`$base-class` default `c--scrollbar-a`, must match the JS `baseClass`). English in code, docs and skill text.
- `package.json`: `version` `1.1.0`; `files` `["dist","scss","skill"]`; `sideEffects` stays `["*.css"]`; the tarball contains no `src/`, `docs/`, `tests/`. No new runtime dependencies; `fflate` only as a devDependency.
- Themes: exactly `light`, `dark`, `neon`, `paper`, `glass`; each carries only `thumb`, `thumb-hover`, `track`, `track-rail`, `width`, `radius`, `style`. The theme `style` is a recommendation applied by JS `update({ style })`, never by CSS.
- The partial must not emit layout or native-bar hiding (the JS injects those).
- The skill: asks one question per turn, proposes before writing, writes nothing without approval, verifies against the installed `dist/index.d.ts`, never invents options, converses in the user's language.
- Install guides contain only verified content; the CDN link is NOT documented until the package is published on npm.

## Review Focus

- `@use '@andresclua/scrollbar/scss'` resolves from an installed tarball (load path `node_modules`), including `with ($theme: neon)`; tested with `npm pack` + install (Task 9).
- `emptyOutDir: true` must not delete `dist/themes.css` (plugin runs after the bundle is written) (Task 3).
- `sb.themes` rules work with `data-scrollbar-theme` on `<html>` for page mode (tracks live in `<body>`) and on a container host (Task 3, 4).
- The panel's "nested SCSS to copy" compiles and produces the same rules as the partial for the same selection (Task 5).
- Drift: every option of `defaults.js`, every mixin and every theme is named in the skill references; the zip contains exactly the files under `skill/` (Task 7, 8).
- Only one instance can own the page `body`: the new example replaces `page-smooth`, not coexist (Task 4).

## File structure

- `scss/_config.scss`, `scss/_blocks.scss`, `scss/_themes.scss`, `scss/_index.scss`, `scss/themes.scss`: the published partial.
- `src/scss/style.scss`: CSS flavor, built on the partial.
- `vite.config.js`: plugin writing `dist/themes.css`. `vite.config.site.js`: new input `skill.html`, `server.fs.allow`.
- `src/js/site/styling/{build-blocks.js,assemble.js,panel.js}`: Styling panel data, pure assembly, UI.
- `src/js/site/install-guide.js`: renders `skill/references/install.md` as tabs.
- `src/js/site/skill.js`, `src/js/site/skill-zip.js`, `src/skill.html`: skill page and download.
- `src/js/site/examples/page-scrollbar.js` (replaces `page-smooth.js`) + its SCSS partial.
- `skill/SKILL.md`, `skill/references/{options,scss-blocks,themes,integration,pitfalls,install}.md`.
- Tests: `tests/scss-partial.test.js`, `tests/scss-themes.test.js`, `tests/helpers-css.js`, `tests/fixtures/style-1.0.0.css`, `tests/site/styling.test.js`, `tests/install-guides.test.js`, `tests/skill-drift.test.js`, `tests/site/skill-zip.test.js`, `tests/consumer.test.js`.

---

### Task 1: SCSS partial core (config + block mixins) and the 1.0.0 baseline

**Files:**
- Create: `scss/_config.scss`, `scss/_blocks.scss`, `scss/_index.scss`, `tests/helpers-css.js`, `tests/fixtures/style-1.0.0.css`, `tests/scss-partial.test.js`

**Interfaces:**
- Produces `tests/helpers-css.js`: `ruleSet(css: string): string[]` — sorted list of `"<at-rule context>|<selector>|<declarations sorted>"` for every flat rule of compiled CSS (handles `@media`/`@supports`; no other nesting).
- Produces config variables (all `!default`): `$base-class: 'c--scrollbar-a'`, `$width: 8px`, `$radius: 999px`, `$thumb: rgba(128,128,128,.55)`, `$thumb-hover: rgba(128,128,128,.8)`, `$track: transparent`, `$track-rail: rgba(128,128,128,.18)`.
- Produces mixins (nested BEM, values read from config): `base`, `thin($fixed: false)`, `rail($fixed: false)`, `autohide`, `css-mode`, `reduced-motion`, `all($fixed: false)`. Each block mixin is wrapped in comment markers `// @block <id> "<label>" [required]` … `// @end` so the site can extract its source. `_index.scss` is `@forward 'config'; @forward 'blocks';`.

- [ ] **Step 1: Snapshot the baseline.** Run `node -e "..."` (or a one-off script) to write `sass.compile('src/scss/style.scss').css` of the CURRENT code to `tests/fixtures/style-1.0.0.css`. Commit this fixture before touching `style.scss`.
- [ ] **Step 2: Write the failing tests** in `tests/scss-partial.test.js` using `sass.compile` with `loadPaths: ['scss']` or an inline `@use` string: `ruleSet` helper parses nested at-rules; compiling `@use 'index' as sb; @include sb.base;` yields rules for `.c--scrollbar-a__track--y`, `.c--scrollbar-a__track--x`, `.c--scrollbar-a__track--page` (z-index `2147483000`), `.c--scrollbar-a__thumb` (+ `:hover` and `.c--scrollbar-a--is-dragging .c--scrollbar-a__thumb`); `sb.thin` emits `[data-scrollbar-style='thin'] > .c--scrollbar-a__track--y` with `width: 4px` for `$width: 8px` and the same selector family for `x`; with `$fixed: true` the attribute key disappears; `sb.rail` background uses `$track-rail`; `sb.autohide` emits `opacity: 0` and the visible-on-state rules with the same selectors as 1.0.0; `sb.css-mode` emits the `scrollbar-color` rule and the `@supports not (scrollbar-color: auto)` `::-webkit-scrollbar` fallback; `with ($thumb: #111, $width: 6px, $base-class: 'x-sb')` changes values and selector prefix.
- [ ] **Step 3: Run `npx vitest run tests/scss-partial.test.js`** — expect FAIL (module not found).
- [ ] **Step 4: Implement** the three SCSS files so each mixin's output matches the corresponding part of `tests/fixtures/style-1.0.0.css` (copy the rules from the current `src/scss/style.scss`, replacing literals with config variables and `#{$b}` with `.#{$base-class}`; keep nested `&__…` BEM style).
- [ ] **Step 5: Run the tests** — expect PASS. Commit `feat: add scss partial with block mixins`.

---

### Task 2: `style.scss` built on the partial, equivalent to 1.0.0

**Files:**
- Modify: `src/scss/style.scss`
- Test: `tests/style-equivalence.test.js` (+ existing `tests/style-css.test.js` must stay green)

**Interfaces:**
- Consumes: Task 1 partial.
- Produces: `src/scss/style.scss` = the `:root` variable block (unchanged values) + `@use '../../scss' as sb with ($thumb: var(--scrollbar-thumb), $thumb-hover: var(--scrollbar-thumb-hover), $radius: var(--scrollbar-radius), $width: var(--scrollbar-width), $track: var(--scrollbar-track, transparent), $track-rail: var(--scrollbar-track, var(--scrollbar-track-rail, rgba(128,128,128,.18))))` + `@include sb.all;`. The header comment documenting the variable contract stays.

- [ ] **Step 1: Write the failing test** `tests/style-equivalence.test.js`: `expect(ruleSet(sass.compile('src/scss/style.scss').css)).toEqual(ruleSet(fixture))` where `fixture` is `tests/fixtures/style-1.0.0.css`. (It passes trivially before the refactor, so first make it fail by temporarily asserting `.length` against an intentionally altered fixture copy, or write it after step 2 and confirm it fails when one mixin is edited; document which you did.)
- [ ] **Step 2: Refactor `style.scss`** as described. Calc-based thin widths must still compile to `calc(var(--scrollbar-width) / 2)` (the `thin` mixin uses `math.div`/`calc()` depending on whether `$width` is a plain length or a `var()`).
- [ ] **Step 3: Run `npx vitest run tests/style-equivalence.test.js tests/style-css.test.js`** — expect PASS; then `npm run build` and confirm `dist/style.css` rule set equals the fixture.
- [ ] **Step 4: Commit** `refactor: build style.scss on the scss partial`.

---

### Task 3: Themes (SCSS maps, literal runtime rules, `themes.css`) and package exposure

**Files:**
- Create: `scss/_themes.scss`, `scss/themes.scss`, `tests/scss-themes.test.js`
- Modify: `scss/_config.scss`, `scss/_index.scss`, `vite.config.js`, `package.json` (`files`, `exports`)

**Interfaces:**
- Consumes: Task 1 partial.
- Produces `$themes` map name -> map with keys `thumb`, `thumb-hover`, `track`, `track-rail`, `width`, `radius`, `style`; values for the five themes copied from the scrollbar variables in `src/js/site/examples/support/themes-data.js` (neon rail, paper thin, etc.).
- Produces config variable `$theme: null !default`; when set, `$thumb`, `$thumb-hover`, `$track`, `$track-rail`, `$width`, `$radius` default to the theme's values (an explicit `with ($thumb: …)` still wins).
- Produces mixins `themes` (for each theme: `[data-scrollbar-theme='<n>'] .c--scrollbar-a__thumb`, `…__track--y`, `…__track--x`, `…__track--page` with LITERAL values) and `themes-vars` (for each theme: `[data-scrollbar-theme='<n>'] { --scrollbar-thumb: …; … }` with CSS variables) and function `theme($name)` returning the map. `scss/themes.scss` = `@use 'index' as sb; @include sb.themes-vars;`.
- Produces Vite plugin `build-themes-css` (in `vite.config.js`, `apply: 'build'`, `closeBundle`): compiles `scss/themes.scss` and writes `dist/themes.css` AFTER the bundle (survives `emptyOutDir`).
- Produces `package.json`: `files: ["dist","scss","skill"]`, `exports` adds `"./scss": { "sass": "./scss/_index.scss", "default": "./scss/_index.scss" }`, `"./scss/*": "./scss/*"`, `"./themes.css": "./dist/themes.css"`.

- [ ] **Step 1: Write the failing tests** (`tests/scss-themes.test.js`): `$themes` has exactly the five names and every theme has all seven keys; `@use 'index' as sb with ($theme: neon); @include sb.base;` yields a thumb background equal to neon's thumb value; an explicit `$thumb` in `with()` wins over the theme; `@include sb.themes` emits, for each theme, the four selector variants with literal values and no `var(` in any value; `themes-vars` emits one `[data-scrollbar-theme=…]` block per theme with `--scrollbar-thumb`, `--scrollbar-thumb-hover`, `--scrollbar-track`, `--scrollbar-track-rail`; after `npm run build`, `dist/themes.css` exists and contains five blocks (test runs the build via `execSync` or reads a fixture produced by compiling `scss/themes.scss` directly; also assert `dist/themes.css` presence in the consumer test of Task 9).
- [ ] **Step 2: Run `npx vitest run tests/scss-themes.test.js`** — FAIL.
- [ ] **Step 3: Implement** `_themes.scss`, config `$theme` handling, the mixins, the Vite plugin and the `package.json` changes.
- [ ] **Step 4: Run tests and `npm run build`** — `dist/` contains `Scrollbar.es.js`, `Scrollbar.umd.cjs`, `style.css`, `index.d.ts`, `themes.css`. Commit `feat: add scss themes and themes.css`.

---

### Task 4: "Page scrollbar" example (replaces `page-smooth`)

**Files:**
- Create: `src/js/site/examples/page-scrollbar.js`, `src/scss/site/examples/_page-scrollbar.scss`
- Modify/Delete: `src/js/site/examples/index.js` (import), remove `page-smooth.js` and `_page-smooth.scss`, `src/scss/site/main.scss`, `tests/site/*` and any other reference to `page-smooth` (grep)
- Test: `tests/site/page-scrollbar.test.js`, extend `tests/site/themes-data.test.js`

**Interfaces:**
- Consumes: `defineExample`, `renderSnippet`, `mountHud`, Task 3 `themes.css` data (imported through `scss/themes.scss`).
- Produces example `id: 'page-scrollbar'`, title "Page scrollbar". Controls: smooth toggle (`aria-pressed`, `enable()`/`disable()`), style radio group (`pill`/`thin`/`rail`), theme radio group (none + five), autoHide checkbox. Theme selection sets `document.documentElement.dataset.scrollbarTheme` and applies the theme's recommended style with `scrollbar.update({ style })`. Pure helper `recommendedStyle(themeName | null): 'pill'|'thin'|'rail'|null` exported from `support/page-scrollbar.js`. Teardown destroys the instance and removes the `data-scrollbar-theme` attribute. The displayed `code` is the snippet that works.

- [ ] **Step 1: Write failing tests:** `recommendedStyle('neon') === 'rail'`, `('paper') === 'thin'`, `(null) === null`, unknown -> `null`; mount calls `update` (spy on `Scrollbar.prototype.update`) on the SAME instance when style/autoHide/theme change; teardown removes the attribute and destroys; extended themes-data test: for each of the five themes, `--scrollbar-thumb`, `--scrollbar-thumb-hover`, `--scrollbar-track`, `--scrollbar-track-rail` in `themes-data.js` equal the values in `scss/_themes.scss` (read by compiling `scss/themes.scss` and parsing the blocks).
- [ ] **Step 2: Run `npx vitest run tests/site/page-scrollbar.test.js tests/site/themes-data.test.js`** — FAIL.
- [ ] **Step 3: Implement** the example and the partial; delete `page-smooth`; fix the grep'd references (including readme/api mentions of the example name).
- [ ] **Step 4: Verify in a real browser** (chrome-devtools MCP, `npm run dev:site`, stop your server after): page bar changes style/theme live; with a theme selected the thumb color on the real page changes; screenshot into the scratchpad. Run `npm test` and `npm run build:site`. Commit `feat: page scrollbar example with live style and theme`.

---

### Task 5: "Styling" panel on the API page

**Files:**
- Create: `src/js/site/styling/build-blocks.js`, `src/js/site/styling/assemble.js`, `src/js/site/styling/panel.js`, `src/scss/site/_styling.scss`, `tests/site/styling.test.js`
- Modify: `vite.config.site.js` (virtual module `virtual:scrollbar-styling`), `src/api.html` (section), `src/js/site/api.js`, `src/scss/site/main.scss`

**Interfaces:**
- `build-blocks.js` (Node only): `buildBlocks(root = process.cwd()): { blocks: Block[], themes: Theme[] }`. `Block = { id, label, required: boolean, source: string, call: string, cssLiteral: string, cssVars: string, lines: { source: number, css: number } }`. `source` is the nested SCSS body of the mixin between the `@block`/`@end` markers with `config.$x` replaced by `$x`; `call` is `@include sb.<id>;`; `cssLiteral` is the mixin compiled with default values; `cssVars` is the mixin compiled with the `var(--scrollbar-*)` values used by `style.scss`. `Theme = { name, style, values }`.
- `assemble.js` (pure): `assemble({ selected: string[], theme: string | null, format: 'scss-partial' | 'scss-nested' | 'css-vars', data }): { text: string, lines: number }`. `base` is always included; blocks in fixed catalogue order. `scss-partial` -> `@use '@andresclua/scrollbar/scss' as sb [with ($theme: <name>)];` + `@include` lines; `scss-nested` -> `$variable` config block + the nested sources of the selected blocks, standalone and compilable; `css-vars` -> the `cssVars` of selected blocks plus the theme's `[data-scrollbar-theme]` block.
- `panel.js`: `mountStylingPanel(root: HTMLElement, data): () => void` — block checklist with line counts and a "minimum" badge on `base`, theme select, a format radio group, output via `renderSnippet`, and a note that layout and native-bar hiding are done by the JS and that `thumbColor`/`trackColor`/`width` should not be combined with your own SCSS.

- [ ] **Step 1: Write failing tests:** `buildBlocks()` returns the blocks in catalogue order with `base.required === true` and positive line counts, five themes; `assemble` returns `base` only for `selected: []`; for every format and for a spread of selections the output is deterministic; `scss-nested` text compiles with `sass` and `ruleSet(compiled)` equals `ruleSet` of the partial output for the same selection and theme; `css-vars` text compiled as plain CSS equals the corresponding rules in `tests/fixtures/style-1.0.0.css` for the selected blocks; panel mount renders one checkbox per block and updates the output when toggled (jsdom).
- [ ] **Step 2: Run `npx vitest run tests/site/styling.test.js`** — FAIL.
- [ ] **Step 3: Implement** the builder, `assemble`, the Vite virtual module (calls `buildBlocks` at build/dev start) and the panel; add a "Styling" section to `src/api.html` (`data-styling` mount, labelled heading) and mount it in `api.js`.
- [ ] **Step 4: Verify in a real browser:** toggling blocks changes the text and the line counts, copy works, the three formats render, no console errors, keyboard operable, narrow width has no overflow; screenshot. `npm test`, `npm run build:site`. Commit `feat: styling panel on the api page`.

---

### Task 6: Install guides for CSS and SCSS (single source, three places)

**Files:**
- Create: `skill/references/install.md`, `src/js/site/install-guide.js`, `tests/install-guides.test.js`
- Modify: `readme.md` (Styling section), `src/api.html` (Install section with tabs), `src/js/site/api.js`, `src/scss/site/_styling.scss` (tabs)

**Interfaces:**
- `install.md` sections (each a `## ` heading): `CSS with variables`, `SCSS (nested, partial)`, `Copy the minimum`, `Which path to choose`, `Common mistakes`. Each section: steps, a minimal pasteable example, and a "How to check it works" part. SCSS section covers Vite/Nuxt, webpack + sass-loader, Next (`sassOptions.includePaths` only when needed), Astro and the Sass CLI (`--load-path=node_modules`), `with (...)`, `$theme`, `@include sb.themes`. No CDN link.
- `install-guide.js`: `parseGuide(markdown: string): { title: string, sections: { heading: string, html?: never, blocks: ... }[] }` plus `mountInstallGuide(root, markdown): () => void` rendering accessible tabs (roving focus, `role="tablist"`).

- [ ] **Step 1: Write failing tests** (`tests/install-guides.test.js`): every fenced block with language `scss` in `install.md` compiles with `sass` using a temporary `node_modules/@andresclua/scrollbar` symlink to the repo root as load path (blocks that are fragments must be marked `<!-- verify:fragment -->` and are checked for balanced braces only); every fenced `css` block parses (balanced braces, no unknown at-rules); every fenced `scss`/`css` block of `install.md` appears verbatim in `readme.md`; the five required section headings exist; no `cdn.jsdelivr` or `unpkg.com` string appears; `parseGuide` returns the five sections; `mountInstallGuide` renders five tabs and switches panels with arrow keys.
- [ ] **Step 2: Run `npx vitest run tests/install-guides.test.js`** — FAIL.
- [ ] **Step 3: Write `install.md`, the readme "Styling" section (same code blocks), the parser/tabs and the API page section.**
- [ ] **Step 4: Verify in the browser** (tabs, keyboard, copy buttons via `renderSnippet`) and with `npm test`. Commit `docs: install guides for css and scss`.

---

### Task 7: The `scrollbar` skill (files and drift tests)

**Files:**
- Create: `skill/SKILL.md`, `skill/references/options.md`, `skill/references/scss-blocks.md`, `skill/references/themes.md`, `skill/references/integration.md`, `skill/references/pitfalls.md`, `tests/skill-drift.test.js`

**Interfaces:**
- `SKILL.md`: YAML frontmatter `name: scrollbar` and a `description` (what it does + trigger phrases: configure/install/style the scrollbar library, SCSS/CSS setup, themes, options); body = the HITL flow from the spec (detect, ask one question per turn with a default, verify against `node_modules/@andresclua/scrollbar/dist/index.d.ts` and readme, propose SCSS + markup + constructor call + the files to touch, WAIT for approval, write only what was approved, offer adjustments), the rules (no files outside what is approved, no `thumbColor`/`trackColor`/`width` with the user's own SCSS, no invented options, user's language), and links to every reference file. Under 500 lines.
- References: `options.md` (every option of `defaults.js` with default and when to use it), `scss-blocks.md` (every mixin of `_blocks.scss`: line count, dependencies, how to assemble the minimum), `themes.md` (five themes: SCSS and CSS usage), `integration.md` (vanilla, Vue/Nuxt, React/Next, Astro, WordPress: init on the client, SSR guard, `destroy()` on unmount, `update({})` after injecting content), `pitfalls.md` (known behaviors from the readme), plus `install.md` from Task 6.

- [ ] **Step 1: Write failing drift tests:** `SKILL.md` frontmatter has `name === 'scrollbar'` and a non-empty `description`; every key of `src/js/core/defaults.js` (import it) appears in `options.md`; every mixin name parsed from `scss/_blocks.scss` appears in `scss-blocks.md`; every theme name from `scss/_themes.scss` appears in `themes.md`; every file in `skill/references/` is linked from `SKILL.md` and every link resolves; `SKILL.md` contains the words "wait for approval" and the verification instruction mentioning `dist/index.d.ts`; `SKILL.md` has fewer than 500 lines; no file mentions a CDN URL.
- [ ] **Step 2: Run `npx vitest run tests/skill-drift.test.js`** — FAIL.
- [ ] **Step 3: Write the skill files** (concise, imperative, English; the integration recipes use code that follows the readme and the real API).
- [ ] **Step 4: Dry-run the skill's flow once by reading `SKILL.md` as a new agent would** (record in your report any step that needs a guess) and fix gaps. Commit `feat: add the scrollbar claude skill`.

---

### Task 8: Skill page and zip download

**Files:**
- Create: `src/skill.html`, `src/js/site/skill.js`, `src/js/site/skill-zip.js`, `tests/site/skill-zip.test.js`
- Modify: `src/partials/nav.html` (link "Skill"), `vite.config.site.js` (input + `server.fs.allow`), `package.json` (devDependency `fflate`), `src/scss/site/*` (page styles)

**Interfaces:**
- `skill-zip.js`: `buildSkillZip(files: Record<string, string>): Uint8Array` using `fflate.zipSync` (paths prefixed `scrollbar/`, i.e. `scrollbar/SKILL.md`, `scrollbar/references/options.md`, …); `SKILL_FILES: Record<string,string>` built with `import.meta.glob('../../../skill/**/*.md', { query: '?raw', import: 'default', eager: true })` keyed by path relative to `skill/`.
- `skill.js`: `mountSkillPage(root)` renders what the skill does (the HITL steps), the file list from `SKILL_FILES`, the install command ``cp -r node_modules/@andresclua/scrollbar/skill .claude/skills/scrollbar``, and a real `<button>` "Download skill (.zip)" that builds the zip, downloads it through a Blob URL, announces "Downloaded" in a polite status region, and on failure shows a message plus a fallback link to the folder on GitHub.

- [ ] **Step 1: Write failing tests:** `buildSkillZip({'SKILL.md':'a','references/x.md':'b'})` unzipped with `fflate.unzipSync` gives `scrollbar/SKILL.md` and `scrollbar/references/x.md` with the same text; the key set of `SKILL_FILES` equals the set of files under `skill/` on disk (read with `fs`); `mountSkillPage` renders the button, the file list and the install command; a failing `URL.createObjectURL` shows the fallback message.
- [ ] **Step 2: Run `npx vitest run tests/site/skill-zip.test.js`** — FAIL.
- [ ] **Step 3: `npm install -D fflate`, implement, add the page, nav link and Vite input; adjust `server.fs.allow` so `?raw` imports outside `src` work in dev and build.**
- [ ] **Step 4: Verify in the browser:** the button downloads `scrollbar-skill.zip`; unzip it in the scratchpad and check the file list equals `skill/`; keyboard operable; no console errors; narrow width without overflow. `npm test`, `npm run build:site`. Commit `feat: skill page with zip download`.

---

### Task 9: Packaging, docs and consumer verification for 1.1.0

**Files:**
- Modify: `package.json` (`version` `1.1.0`, final `files`/`exports`), `CHANGELOG.md`, `readme.md` (Skill section, Themes section, SCSS usage), `src/api.html` if needed
- Test: `tests/consumer.test.js`

**Interfaces:**
- `tests/consumer.test.js`: runs `npm pack --pack-destination <tmp>`, extracts the tarball into `<tmp>/node_modules/@andresclua/scrollbar` and checks: the file list has `dist/{Scrollbar.es.js,Scrollbar.umd.cjs,style.css,themes.css,index.d.ts}`, `scss/*.scss`, `skill/**`, `LICENSE`, `package.json`, `readme.md` and NOTHING under `src/`, `docs/`, `tests/`; compiles `@use '@andresclua/scrollbar/scss' as sb with ($theme: neon); @include sb.all; @include sb.themes;` with `loadPaths: [<tmp>/node_modules]` and with Sass's `NodePackageImporter` (report which one works); compiles every `scss` block of `skill/references/install.md` against that load path; asserts `skill/**` in the tarball equals the file set of `SKILL_FILES`. Generous timeout (60 s).

- [ ] **Step 1: Write the failing test and run it** (`npx vitest run tests/consumer.test.js`) — FAIL until `version`/`files` are right.
- [ ] **Step 2: Update `package.json`, `CHANGELOG.md` (a `1.1.0 - 2026-12-01` entry: SCSS partial and themes, `themes.css`, install guides, Styling panel, Page scrollbar example, Claude skill and download), and the readme sections (Skill: what it does, install with `cp -r`, download; Themes; SCSS).**
- [ ] **Step 3: Run `npm test`, `npm run build`, `npm run build:site`, `npm pack --dry-run`** — all green, no warnings; paste the tarball file list in the report.
- [ ] **Step 4: Commit** `chore: release prep for 1.1.0`. Do NOT push or publish.
