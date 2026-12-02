# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
