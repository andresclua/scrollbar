# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
