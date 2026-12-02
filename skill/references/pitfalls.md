# Pitfalls

Known behaviors of the library (from the readme's "Known behaviors" and the source), as symptom and fix. Check the proposal against this list before showing it to the user, and use it when the user reports a problem. Style-loading mistakes (no style, wrong `baseClass`, theme attribute on the wrong element) are in [install.md](install.md), section "Common mistakes".

## Before proposing

- [ ] The container has a `height` or `max-height` (a width for `axis: 'x'`), and exactly one direct `__content` child.
- [ ] The instance is created on the client only and destroyed when its owner unmounts.
- [ ] With the user's own SCSS or copied CSS: `width: null`, no `thumbColor`, no `trackColor`.
- [ ] `baseClass` changed: `$base-class`, `activeClass` and `draggingClass` changed to match (the dragging class is `<base>--second`). Use a dedicated block for `baseClass`, not one that already has `__overlay` elements or a `--second` variant: the project's own `__overlay` rules would style the library's overlays too (the injected positioning only matches overlays that carry `data-scrollbar-axis`), and `--second` is removed from the container when a drag ends.
- [ ] Every non-default `style` / `autoHide` / `mode: 'css'` has its block (`sb.thin`, `sb.rail`, `sb.autohide`, `sb.css-mode`).
- [ ] `sb.themes` comes after the block mixins, is used for `native` or `simulated` only (`mode: 'css'` needs `themes.css` or `$theme`), and with one runtime theme per subtree.
- [ ] Content added after init triggers `update({})`.
- [ ] The project's own CSS or SCSS that moves or restyles a bar uses the attribute form (`.panel > .c--scrollbar-a__overlay[data-scrollbar-axis='y']`, plus the host attribute when it must beat thin, rail, theme or corner-inset rules), and the installed version is 2.x (1.x names: see [migration.md](migration.md)).

## Symptom and fix

| Symptom | Cause | Fix |
| --- | --- | --- |
| The bar covers the end of each line of text. | Tracks are overlays and reserve no space. | Add right padding to `__content` (bottom padding for `axis: 'x'`), at least the bar width. |
| The thumb has the wrong size after content loads. | The instance does not observe added children. | Call `scrollbar.update({})` after injecting content. |
| A project rule on `.c--scrollbar-a__overlay` (for `top`, `right`, `width`, `background`...) has no effect. | The library's bar rules key on `[data-scrollbar-axis]` (specificity (0,2,0), (0,3,0) for the corner inset); the plain class, even with one parent class, only ties and the injected style comes later. | Use the attribute form: `.panel > .c--scrollbar-a__overlay[data-scrollbar-axis='y'] { ... }`. The attribute form (0,3,0) beats the base bar rules (0,2,0) but only ties with the thin, rail, theme and corner-inset rules (all (0,3,0)): load your rule after the library styles, or add the host attribute, for example `.my-list[data-scrollbar-style] > .c--scrollbar-a__overlay[data-scrollbar-axis='y']` (0,4,0). |
| Project rules for the track, thumb or dragging classes of 1.x do nothing. | 2.0.0 renamed them. | See [migration.md](migration.md). |
| Nothing changes on a phone or tablet. | `disableTouch: true` (default) makes the instance inert on coarse pointers: `active === false`, native scrolling, methods are no-ops, `onInit` is not called. | Expected. Pass `disableTouch: false` only if the user wants the custom bar on touch. |
| No bar on a container. | The content does not overflow (no `height` / `max-height`), so the track gets the `hidden` attribute. | Give the container a height or max-height. |
| `onScroll` never fires. | `mode: 'css'` has no scroll listener. | Use `native` or `simulated` for scroll callbacks. |
| `progressX` is always `0`. | Progress is `0` for an axis not enabled by `axis`; `x` and `y` are always the real offsets. | Use `axis: 'x'` or `'both'`. |
| An animated `scrollTo(..., true)` jumps back or stutters. | Mandatory CSS `scroll-snap-type` pulls the position back during the animation. | Turn snap off while animating (for example `scroll-snap-type: none` before the call, restored when done). |
| `scrollTo(..., true)` is instant. | The user has `prefers-reduced-motion: reduce`. | Expected. |
| A nested scroller inside a `simulated` container no longer scrolls with the wheel. | In container mode nested scrollers get no special handling; their wheel bubbles to the container. | In the nested scroller's own `wheel` handler call `event.preventDefault()`: the library skips events that are `defaultPrevented`. (Page mode already skips nested scrollers with room.) |
| `simulated` does not ease the wheel for some users. | With `prefers-reduced-motion: reduce` `simulated` drops wheel easing and scrolls natively. | Expected. |
| Ctrl+wheel does not ease. | `simulated` leaves zoom gestures alone on purpose. | Expected. |
| The page scrolls under an open modal or drawer (page mode, `simulated`). | In page mode `simulated` ignores wheel events inside a modal `<dialog>` (opened with `showModal()`) and leaves the page alone when `html` or `body` has `overflow: hidden` or `clip` on the wheel's axis. A modal that is neither, and does not lock the page, lets the wheel reach the page. | Lock the page while the modal is open (`overflow: hidden` on `html` or `body`, as modal and drawer libraries do), or use `<dialog>` with `showModal()`. |
| `scroll-behavior: smooth` adds a second animation. | It does not: library writes use `behavior: 'instant'`. | Nothing to fix. |
| Right-click or middle-click on the thumb does nothing. | Only the primary button drags. | Expected. |
| An error in `onScroll` should crash but the bar keeps working. | Callback errors are reported (`reportError`) and the instance continues. | Check the console. |
| After `destroy()` the native bar is back and the container still clips. | The injected layout style stays (`overflow: hidden` on the container, `overflow: auto` on `__content`). | Expected: content stays scrollable with the native bar. Remove the classes if the container must go back to normal flow. |
| `css` mode ignores `width`. | `scrollbar-width` is only `thin` (style `thin`) or `auto`; `width` only reaches the `::-webkit-scrollbar` fallback. | Use `style: 'thin'` for a thinner native bar. |
| A second instance on the same element, or a second page instance, kills the first. | One instance per element; page mode allows one per page. | Keep one instance and change it with `update()`. |
| There is no `disabled` property. | No public getter. | Track the state yourself after `disable()` / `enable()`. |
| `position: sticky` or anchors break with `simulated`. | They should not: `simulated` animates the real scroll position, no transforms. | Look for another cause (an ancestor with `overflow`). |
| The rail color is lost with `sb.themes` while the `style` stays `pill`. | `sb.thin(true)` / `sb.rail(true)` (fixed) drop the style scope: the themed track rule beats the unscoped fixed rail rule. | Switch `style` along with the theme, or use the keyed (non-fixed) mixins with `sb.themes`. |
| Corner overlap with `axis: 'both'` and a custom width. | The corner gap is computed from `--scrollbar-width` (fallback `8px`), which `width: null` leaves to CSS. | Set `--scrollbar-width` in the project's CSS to the SCSS `$width`. |
