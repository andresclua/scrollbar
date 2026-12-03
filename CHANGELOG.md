# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [3.0.0] - 2026-12-03

### BREAKING
- **The library has its own class names.** The container is `scrollbar` with one `scrollbar__content` child (both written in the markup), each bar is a `scrollbar__wrapper` with an axis modifier (`scrollbar__wrapper--y`, `--x`, plus `--page` in page mode), the thumb is `scrollbar__item`, the states are `scrollbar--is-scrolling` (scrolling) and `scrollbar--is-active` (dragging), and the variants are `scrollbar--secondary` and `scrollbar--tertiary`. No `c--` prefix, no Terra words, no compatibility aliases: update your markup, CSS, SCSS, JS queries and tests (see the migration tables below). In a Terra project keep your component class next to `scrollbar` and add `'scrollbar'` to `stylelint-terra/flexible.mjs` (readme, "Using it in a Terra project").
- **`--is-active` changed meaning: it is now the dragging state.** The scrolling state is `scrollbar--is-scrolling`; see the warning in the migration notes below.
- **The class names are fixed.** The three class-name options and the SCSS class variable are removed; passing them does nothing.
- **`style` takes `'primary' | 'secondary' | 'tertiary'`** (default `'primary'`) and adds the variant modifier to the container (none for `primary`). The `style` option owns the variant modifier: a `scrollbar--secondary` or `scrollbar--tertiary` written in the markup is replaced on init by the one `style` sets (none for `primary`) and removed on `disable()` and `destroy()`. In `css` mode `secondary` maps to `scrollbar-width: thin`. The themes recommend the new values.
- **The SCSS variables carry a `scrollbar-` prefix** (`$scrollbar-width`, `$scrollbar-radius`, `$scrollbar-thumb`, `$scrollbar-thumb-hover`, `$scrollbar-track`, `$scrollbar-track-rail`, `$scrollbar-theme`) and the variant mixins are `sb.secondary` and `sb.tertiary` (same `$fixed` argument).
- **The bar rules are one class level lower.** The library's wrapper rules key on the modifier classes: base (0,1,0), secondary, tertiary, theme and corner inset (0,2,0). The modifier form `.my-list > .scrollbar__wrapper--y` (0,2,0) beats the base bar rules (0,1,0) but only ties with the secondary, tertiary, theme and corner-inset rules (all (0,2,0)). Against the secondary, tertiary and theme rules, loading your rule after the library styles is enough. The corner inset (the `bottom` of the y bar and the `right` of the x bar while both bars show) is injected at runtime, appended to the end of `<head>` after your stylesheets, so load order cannot beat it and only a stronger selector wins: in a container add the block class, `.my-list.scrollbar > .scrollbar__wrapper--y` (0,3,0); in page mode key on the body, `body[data-scrollbar-both] > .scrollbar__wrapper--y` (0,2,1). A project rule that kept its old selector with the new names can now tie or win where it used to lose (see the migration notes).

### Changed
- The injected styles, `dist/style.css`, the SCSS partial, `sb.themes`, the Styling panel, its "Copy the minimum" blocks, the install guides, the site and the Claude Code skill use the new names. `dist/style.css` is the 2.0.0 stylesheet with the selectors renamed; the declarations and the cascade outcomes are the same. `dist/themes.css` holds only CSS variables, so its users are unaffected.
- An active instance is marked with `data-scrollbar-init` on the container (on `body` in page mode); the native bar is hidden only under it, as before.
- Page mode: `body` gets only the modifiers, never the `scrollbar` block class, so the container layout never reaches the page; the variant, auto-hide and theme rules key on the modifiers and still apply to the page bars.
- The skill reads the installed version: with 2.x or 1.x it says the class names differ (and that `--is-active` changed meaning) and offers to upgrade (never without asking) or to keep the installed names. It explains the Terra sibling class and the `flexible.mjs` line.

### Added
- **Using it in a Terra project** and **Migrating to 3.0** sections in the readme; `skill/references/migration.md` covers 2.x and 1.x installs.
- A known limitation in the readme: a `.scrollbar` element that is not this library's gets the zero-specificity injected layout.
- Tests that every class the library generates is in the 3.0 list and that the docs, skill and site do not use the 2.0 or 1.x names.

### Fixed
- The injected positioning of the bars in 2.0.0 matched any element with the same block and element names, so a project block that already had elements of that name got the library's positioning. The fix (tie the positioning to the axis attribute) was never released as 2.0.1; it ships here and is superseded by the 3.0 names: every injected positioning and sizing rule matches only the library's own tracks, the `scrollbar__wrapper` direct children of a host carrying `data-scrollbar-init` (the container, or `body` in page mode), and their `scrollbar__item`. The tie is wrapped in `:where()`, so the specificities stay the ones listed above, and a `scrollbar__wrapper` or `scrollbar__item` of your own elsewhere on the page gets none of these declarations.

### Migration
<!-- migration-allowlist: this subsection is the only part of the 3.0.0 entry that may name the 2.0 and 1.x names (tests/stale-names.test.js) -->

`--is-active` changed meaning: `c--scrollbar-a--is-active` was the scrolling state, `scrollbar--is-active` is the dragging state (scrolling is now `scrollbar--is-scrolling`). A rule or a JS check that used `--is-active` for "the user is scrolling" (an auto-hide of your own, a scroll shadow) now fires only while a thumb is dragged: rename it to `scrollbar--is-scrolling`.

The 2.0 `style` values are not aliases: `'pill'`, `'thin'`, `'rail'` (or any value other than `'primary' | 'secondary' | 'tertiary'`) render as `primary`, and the constructor and `update()` log one `console.warn` per call that names the replacement (`'pill'` → `'primary'`, `'thin'` → `'secondary'`, `'rail'` → `'tertiary'`).

#### 2.0 to 3.0

| 2.0 | 3.0 |
| --- | --- |
| `c--scrollbar-a` | `scrollbar` (in a Terra project keep `c--scrollbar-a` next to it) |
| `c--scrollbar-a__content` | `scrollbar__content` |
| `c--scrollbar-a__overlay` | `scrollbar__wrapper` |
| `[data-scrollbar-axis='y']` | `scrollbar__wrapper--y` |
| `[data-scrollbar-axis='x']` | `scrollbar__wrapper--x` |
| `[data-scrollbar-page]` | `scrollbar__wrapper--page` (on the page wrappers, together with the axis modifier) |
| `c--scrollbar-a__overlay__item` | `scrollbar__item` |
| `c--scrollbar-a--is-active` | `scrollbar--is-scrolling` |
| `c--scrollbar-a--second` | `scrollbar--is-active` |
| `[data-scrollbar-style='thin']` | `scrollbar--secondary` |
| `[data-scrollbar-style='rail']` | `scrollbar--tertiary` |
| `[data-scrollbar-style]` (any instance) | `[data-scrollbar-init]` |
| `style: 'pill'` | `style: 'primary'` (no modifier class) |
| `style: 'thin'` | `style: 'secondary'` |
| `style: 'rail'` | `style: 'tertiary'` |
| `sb.thin` | `sb.secondary` (same `$fixed` argument) |
| `sb.rail` | `sb.tertiary` (same `$fixed` argument) |
| `$base-class` | removed: the class names are fixed |
| `baseClass` | removed: the class names are fixed |
| `activeClass` | removed: the scrolling state is always `scrollbar--is-scrolling` |
| `draggingClass` | removed: the dragging state is always `scrollbar--is-active` |
| `$width` | `$scrollbar-width` |
| `$radius` | `$scrollbar-radius` |
| `$thumb` | `$scrollbar-thumb` |
| `$thumb-hover` | `$scrollbar-thumb-hover` |
| `$track` | `$scrollbar-track` |
| `$track-rail` | `$scrollbar-track-rail` |
| `$theme` | `$scrollbar-theme` |

#### 1.x to 3.0

| 1.x | 3.0 |
| --- | --- |
| `c--scrollbar-a` | `scrollbar` |
| `c--scrollbar-a__content` | `scrollbar__content` |
| `c--scrollbar-a__track--y` | `scrollbar__wrapper scrollbar__wrapper--y` |
| `c--scrollbar-a__track--x` | `scrollbar__wrapper scrollbar__wrapper--x` |
| `c--scrollbar-a__track--page` | `scrollbar__wrapper--page` (together with the axis modifier) |
| `c--scrollbar-a__thumb` | `scrollbar__item` (a child of the wrapper) |
| `c--scrollbar-a--is-active` | `scrollbar--is-scrolling` |
| `c--scrollbar-a--is-dragging` | `scrollbar--is-active` |

The 1.x `data-scrollbar-style` values, options, mixins and variables map as in the 2.0 table (1.x had the same ones).

The markup must add `scrollbar` to the container and `scrollbar__content` to its child: without `scrollbar__content` the constructor throws `Scrollbar: missing .scrollbar__content`, and without `scrollbar` the injected layout and the native-bar hiding do not apply. In 3.0 the library's wrapper rules are one class level lower than in 2.0: a project rule like `.scrollbar__wrapper--y { ... }` (0,1,0) now ties with the library's base rule and load order decides, where in 2.0 the equivalent `.c--scrollbar-a__overlay` (0,1,0) lost to `.c--scrollbar-a__overlay[data-scrollbar-axis='y']` (0,2,0). Rules that used to need the attribute form to win can drop it: `.my-list > .scrollbar__wrapper--y` (0,2,0) has the same standing against the 3.0 rules as `.my-list > .c--scrollbar-a__overlay[data-scrollbar-axis='y']` (0,3,0) had against the 2.0 ones. If your own rules on the old names were the only bar styles you had, after upgrading the wrappers get no width, so no bar shows while the native bar stays hidden, and JS querying the old names gets `null`. The `<style data-scrollbar-page>` that hides the native bar in `<head>` keeps its marker, but the page tracks no longer carry `data-scrollbar-page`: as a hook, query `.scrollbar__wrapper--page`. Re-copy any "minimum" block you pasted from older docs.

## [2.0.0] - 2026-12-02

### BREAKING
- **The classes the library generates were renamed to Terra's reserved BEM words.** The bars are now `__overlay` elements with a `data-scrollbar-axis` attribute and the thumb is `__overlay__item`; the dragging state is `--second`. There are no compatibility aliases: update your own CSS, SCSS, JS queries and tests (see the migration table below).
- **The `draggingClass` default changed** to `'c--scrollbar-a--second'`. Option names are unchanged and `activeClass` stays `'c--scrollbar-a--is-active'`.  See the migration notes: a custom `draggingClass` is affected, because the stylesheet and the SCSS partial now key on `<base>--second`.
- **The bar rules are now keyed on `[data-scrollbar-axis]`**, so they are stronger than before: the library's overlay rules have specificity (0,2,0) (corner inset (0,3,0)). Your own overrides of width, height, position or background must use the attribute form, for example `.my-list > .c--scrollbar-a__overlay[data-scrollbar-axis='y']`; the plain `__overlay` class (0,1,0) cannot override them. The attribute form (0,3,0) beats the base bar rules (0,2,0) but only ties with the thin, rail, theme and corner-inset rules (all (0,3,0)): load your rule after the library styles, or add the host attribute, for example `.my-list[data-scrollbar-style] > .c--scrollbar-a__overlay[data-scrollbar-axis='y']` (0,4,0).

### Changed
- The SCSS partial, the five themes (SCSS maps and `sb.themes`), `dist/style.css` and the injected base style use the new names. `dist/themes.css` holds only CSS variables (no class names), so its users are unaffected. `dist/style.css` is the 1.x stylesheet with the selectors renamed; the declarations and the cascade outcomes are the same.
- The Styling panel, its "Copy the minimum" blocks, the install guides, the examples page and the Claude Code skill use the new names.
- The skill reads the installed version: with 1.x it says the class names differ and offers to upgrade (never without asking) or to use the 1.x names.

### Added
- **Migrating from 1.x** section in the readme and `skill/references/migration.md`.
- Page mode overlays carry `data-scrollbar-page`; every overlay carries `data-scrollbar-axis="y"` or `"x"`.
- Tests that every generated class is built from Terra's reserved words and that the docs, skill and site do not use the old names.

### Migration
<!-- migration-allowlist: this subsection is the only part of the 2.0.0 entry that may name the 1.x classes (tests/stale-names.test.js) -->

| 1.x | 2.0.0 |
| --- | --- |
| `c--scrollbar-a__track--y` | `c--scrollbar-a__overlay[data-scrollbar-axis='y']` |
| `c--scrollbar-a__track--x` | `c--scrollbar-a__overlay[data-scrollbar-axis='x']` |
| `c--scrollbar-a__track--page` | `c--scrollbar-a__overlay[data-scrollbar-page]` (also has `data-scrollbar-axis`) |
| `c--scrollbar-a__thumb` | `c--scrollbar-a__overlay__item` |
| `c--scrollbar-a--is-dragging` | `c--scrollbar-a--second` |

In SCSS, `&__track--y` becomes `&__overlay[data-scrollbar-axis='y']`, `&__thumb` becomes `&__overlay__item` and `#{$b}--is-dragging &` becomes `#{$b}--second &`. Re-copy any "minimum" block you pasted from the 1.1.0 docs. The stylesheet and the SCSS partial key on `<base>--second` (`c--scrollbar-a--second` for the default base), so a setup that passed `<base>--is-dragging` as `draggingClass` (the pattern the 1.x docs showed for a custom `baseClass`) must change it to `<base>--second` or keep your own dragging rules; otherwise the dragging colour, the grabbing cursor and the auto-hide "stay visible while dragging" rule stop applying, with no error. If your own rules on the old names were the only bar styles you had, after upgrading the overlays get no width, so no bar shows while the native bar stays hidden, and JS querying the old names gets `null`. `data-scrollbar-page` also marks the `<style data-scrollbar-page>` that hides the native bar in `<head>`: as a hook, query `.c--scrollbar-a__overlay[data-scrollbar-page]`.

## [1.1.0] - 2026-12-01

### Added
- **SCSS partial** `@andresclua/scrollbar/scss` with one mixin per block (`base`, `thin`, `rail`, `autohide`, `reduced-motion`, `css-mode`) plus `all`, configured with `@use ... with (...)`: `$base-class`, `$theme`, `$width`, `$radius`, `$thumb`, `$thumb-hover`, `$track` and `$track-rail`
- **Five themes** (`light`, `dark`, `neon`, `paper`, `glass`) as SCSS maps: pick one at compile time with `$theme`, or include `sb.themes` to switch at runtime with `data-scrollbar-theme`
- **`dist/themes.css`** (`@andresclua/scrollbar/themes.css`): the same themes as CSS variables for the CSS route, used together with `style.css`
- **Install guides** for the CSS and SCSS routes (`skill/references/install.md`, the readme "Styling setup" section and the Install tabs on the API page)
- **Styling panel** on the API page
- **"Page scrollbar" example** on the examples page, replacing "Smooth page scroll"
- **Claude Code skill** `scrollbar` in `skill/`, which sets the library up one question at a time and writes nothing until you approve; copy it into `.claude/skills/` or download the zip from the new Skill page of the site

### Changed
- `style.scss` is now built on the SCSS partial. The compiled `dist/style.css` is unchanged and equivalent to 1.0.0

## [1.0.0] - 2026-12-01

### Added
- **Three modes**: `native` (custom thumb over the real scroll), `css` (styles the native bar with `scrollbar-width` / `scrollbar-color`, `::-webkit-scrollbar` fallback) and `simulated` (eased wheel scrolling on the real scroll position, no transforms)
- **Axes**: `y`, `x` and `both`, with a corner inset when both bars are visible
- **Styles**: `pill`, `thin` and `rail`
- **Auto-hide** with `autoHide` and `autoHideDelay`
- **Page mode**: `element: 'body'` (or `document.body` / `document.documentElement`, treated as `body`) decorates the page scrollbar
- **Draggable thumbs** with pointer events, and `minThumbSize`
- **Methods**: `update()`, `scrollTo({ x, y }, smooth)`, `disable()`, `enable()`, `destroy()` and the `active` property
- **Callbacks**: `onInit`, `onScroll` (`{ x, y, progressX, progressY }`) and `onDestroy`
- **CSS variables**: `--scrollbar-width`, `--scrollbar-thumb`, `--scrollbar-thumb-hover`, `--scrollbar-track`, `--scrollbar-track-rail` and `--scrollbar-radius`, plus an optional `style.css`
- **Touch opt-out** with `disableTouch` (default `true`): the instance is inert and the native scrolling is untouched
- **Reduced motion**: wheel easing and animated `scrollTo` respect `prefers-reduced-motion`
- **SSR-safe import**: nothing touches `window` or `document` until an instance is created
- **TypeScript types** (`dist/index.d.ts`)
- **Example site** with a home page, an API page with a live playground, and an examples page with 10 examples
