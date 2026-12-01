# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
