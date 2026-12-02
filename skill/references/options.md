# Options and methods

Source of truth: `src/js/core/defaults.js` and `dist/index.d.ts` of the installed package. If the installed `node_modules/@andresclua/scrollbar/dist/index.d.ts` disagrees with this file, the installed file wins: tell the user about the mismatch.

Options passed as `undefined` are ignored and keep their default.

## Contents

- [Required](#required)
- [Behavior](#behavior)
- [Look](#look)
- [Class names](#class-names)
- [Callbacks](#callbacks)
- [Methods and property](#methods-and-property)
- [Choosing quickly](#choosing-quickly)

## Required

| Option | Type | Default | Use it |
| --- | --- | --- | --- |
| `element` | `string \| HTMLElement` | required | The container, or `'body'` for the whole page. `'body'`, `document.body` and `document.documentElement` enable page mode (`html` is treated as `body`). A selector that matches nothing throws `Scrollbar: element not found`. In container mode a container without a `.<baseClass>__content` child throws `Scrollbar: missing .<baseClass>__content`. A selector string initializes only the first match (`document.querySelector`): loop over `querySelectorAll` for several containers. |

## Behavior

| Option | Type | Default | Use it |
| --- | --- | --- | --- |
| `mode` | `'native' \| 'css' \| 'simulated'` | `'native'` | `native`: hides the native bar and draws a draggable thumb; scrolling stays native. Default and the right answer for most projects. `css`: keeps the native bar and only tints it (`scrollbar-width`, `scrollbar-color`); no tracks, no scroll listener, so `onScroll` never fires. Pick it for the lightest setup. `simulated`: `native` plus eased wheel scrolling driven by `lerp`; it drops the wheel easing and scrolls natively under `prefers-reduced-motion: reduce`. Pick it only when the user asks for smooth wheel scrolling. Changing `mode` with `update()` rebuilds the instance. |
| `axis` | `'y' \| 'x' \| 'both'` | `'y'` | Which bars to draw. `'x'` needs a container with a width that its content overflows. `'both'` draws two tracks; when both overflow the container gets `data-scrollbar-both="true"` and the tracks leave a corner gap computed from `--scrollbar-width` (fallback `8px`). Changing `axis` with `update()` rebuilds the tracks. |
| `autoHide` | `boolean` | `false` | Fade the bar when idle. Sets `data-scrollbar-autohide="true"` on the container (on `body` in page mode). Needs the `autohide` style block (`sb.autohide`, or `style.css`). |
| `autoHideDelay` | `number` (ms) | `800` | How long `activeClass` stays after the last scroll, which is how long an auto-hidden bar stays visible. Raise it if the bar disappears too fast. |
| `lerp` | `number` (0 to 1) | `0.1` | Easing factor for `simulated` wheel scrolling (not applied under `prefers-reduced-motion: reduce`) and for `scrollTo(..., true)` in every mode. Lower is smoother and slower. Values outside `(0, 1]` fall back to `0.1`. |
| `disableTouch` | `boolean` | `true` | Leave touch devices (`pointer: coarse`) alone: the instance is inert (`active === false`) and the native bar stays. Set `false` only if the user wants the custom bar on touch devices too. |
| `minThumbSize` | `number` (px) | `32` | Minimum thumb length, so very long content keeps a grabbable thumb. |

## Look

| Option | Type | Default | Use it |
| --- | --- | --- | --- |
| `style` | `'pill' \| 'thin' \| 'rail'` | `'pill'` | Sets `data-scrollbar-style` on the container (on `body` in page mode). `pill`: rounded thumb, uses `sb.base` only. `thin`: half the width, needs `sb.thin`. `rail`: visible track, needs `sb.rail`. In `css` mode `thin` maps to `scrollbar-width: thin` and everything else to `auto`. Each built-in theme recommends one, see [themes.md](themes.md). |
| `width` | `number \| null` (px) | `8` | Writes `--scrollbar-width` inline on the container, which beats any stylesheet. Only useful with `style.css` (the CSS-variables route). Pass `width: null` whenever the user's own SCSS or CSS sets the size. In `css` mode it only affects the `::-webkit-scrollbar` fallback. |
| `thumbColor` | `string \| null` | `null` | Writes `--scrollbar-thumb` inline. Only for the CSS-variables route (`style.css`). Never use it with the user's own SCSS: compiled literal values never read the variable. |
| `trackColor` | `string \| null` | `null` | Writes `--scrollbar-track` inline. Same rule as `thumbColor`. In `css` mode, when either color is set, `scrollbar-color` is written inline on the scroller. |

When `thumbColor` / `trackColor` / `width` go back to `null` (and on `disable()` and `destroy()`), any inline value the developer had set before is restored.

## Class names

| Option | Type | Default | Use it |
| --- | --- | --- | --- |
| `baseClass` | `string` | `'c--scrollbar-a'` | Base BEM class of the container; children are `<baseClass>__content` and, per axis, `<baseClass>__overlay` (with `data-scrollbar-axis`) holding `<baseClass>__overlay__item`. Fixed at construction: `update()` ignores it. `style.css` only targets the default. With SCSS set `$base-class` to the same string. Change it only when the project's naming convention requires it. Use a dedicated block for `baseClass`, not one that already has `__overlay` elements or a `--second` variant: the project's own `__overlay` rules would style the library's overlays too (the injected positioning only matches overlays that carry `data-scrollbar-axis`), and `--second` is removed from the container when a drag ends. |
| `activeClass` | `string` | `'c--scrollbar-a--is-active'` | Added to the container while scrolling, removed `autoHideDelay` ms later. Its default does not follow `baseClass`: pass it too when `baseClass` changes. |
| `draggingClass` | `string` | `'c--scrollbar-a--second'` | Added to the container while a thumb is dragged (only the default changed in 2.0.0, not the option name). Same rule as `activeClass`. With a custom `baseClass` pass `<base>--second`: the partial keys on it. |

Custom class example, the SCSS and the options use the same names:

```scss
@use '@andresclua/scrollbar/scss' as sb with ($base-class: 'my-scroll');

@include sb.base;
@include sb.reduced-motion;
```

```js
import Scrollbar from '@andresclua/scrollbar';

new Scrollbar({
  element: '.my-scroll',
  baseClass: 'my-scroll',
  activeClass: 'my-scroll--is-active',
  draggingClass: 'my-scroll--second',
  width: null,
});
```

## Callbacks

| Option | Type | Default | Use it |
| --- | --- | --- | --- |
| `onInit` | `((el) => void) \| null` | `null` | Called once after initialization with the container (`body` in page mode). Not called on an inert touch instance. |
| `onScroll` | `((position, el) => void) \| null` | `null` | Called on every scroll with `{ x, y, progressX, progressY }` (offsets in px, progress 0 to 1; progress is `0` for an axis not enabled by `axis`). Never fires in `css` mode. Use it for progress bars or scroll-linked UI. |
| `onDestroy` | `((el) => void) \| null` | `null` | Called after `destroy()`. |

An error thrown inside a callback is reported (`reportError`, or rethrown asynchronously) and does not break the instance.

## Methods and property

| Member | What it does |
| --- | --- |
| `update(newOptions = {})` | Merges options and re-renders. `element` and `baseClass` are ignored. Call `update({})` after injecting content: the instance does not observe added children. Use `update({ style: 'rail' })` to apply a theme's recommended style at runtime. |
| `scrollTo({ x, y }, smooth = false)` | Scrolls to a position in px, clamped. `smooth = true` eases with `lerp` (instant under `prefers-reduced-motion: reduce`). Axes left out are not touched. |
| `disable()` | Removes tracks, listeners and inline hooks and shows the native bar. The instance is kept. |
| `enable()` | Re-enables after `disable()`. |
| `destroy()` | Tears everything down and calls `onDestroy`. A second call does nothing. Call it when the component that owns the container unmounts. |
| `active` | `boolean` property. `false` when the instance is inert (touch device with `disableTouch: true`); then every method is a no-op. |

One instance per element: creating a new one on the same element (or a second page instance) destroys the previous one.

## Choosing quickly

| The user wants | Options |
| --- | --- |
| A styled bar, nothing else | defaults: `{ element }` (`mode: 'native'`, `axis: 'y'`, `style: 'pill'`) |
| Thin bar that fades when idle | `{ style: 'thin', autoHide: true }` |
| Visible track | `{ style: 'rail' }` |
| Smooth wheel scrolling on the page | `{ element: 'body', mode: 'simulated' }` |
| Lightest possible, native bar only tinted | `{ mode: 'css' }` |
| Own SCSS or copied CSS owns the look | add `width: null`, never pass `thumbColor` / `trackColor` |
