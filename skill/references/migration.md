# Migrating to 3.0

3.0.0 gives the library its own class names: the `scrollbar` block with its elements and modifiers, no `c--` prefix and no Terra words. The three class-name options are gone, the `style` values are renamed, the SCSS variables carry a `scrollbar-` prefix and `sb.thin` / `sb.rail` are `sb.secondary` / `sb.tertiary`. Behavior is the same and there are no compatibility aliases. This file is the only place in the skill that names the 2.x and 1.x names.

**`--is-active` changed meaning: `c--scrollbar-a--is-active` was the scrolling state, `scrollbar--is-active` is the dragging state (scrolling is now `scrollbar--is-scrolling`).** A rule or a JS check that used `--is-active` for "the user is scrolling" (an auto-hide of your own, a scroll shadow) now fires only while a thumb is dragged: rename it to `scrollbar--is-scrolling`.

## Names, 2.0 to 3.0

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

## Names, 1.x to 3.0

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

## Which names to write

Read the installed version (`node_modules/@andresclua/scrollbar/package.json`).

- `3.x`: write the 3.0 names, as the other references do.
- `2.x` or `1.x`: tell the user the class names differ (and that `--is-active` changed meaning) and offer to upgrade first (confirm before running the install command) or to keep the installed version and write its names from the left column of the matching table. Never mix two sets of names in one proposal.

## Updating the project's own code

Search the project (`grep -rnE "c--scrollbar-a__|c--scrollbar-a--|data-scrollbar-(axis|page|style)|baseClass|activeClass|draggingClass|sb\.(thin|rail)|base-class|__track|__thumb|is-dragging"`) and change:

```scss
// 2.0
.my-list {
  > .c--scrollbar-a__overlay[data-scrollbar-axis='y'] { top: 48px; }
  .c--scrollbar-a__overlay__item { box-shadow: 0 0 6px #000; }
  &.c--scrollbar-a--is-active { outline: 1px solid; }
}
// 3.0
.my-list {
  > .scrollbar__wrapper--y { top: 48px; }
  .scrollbar__item { box-shadow: 0 0 6px #000; }
  &.scrollbar--is-scrolling { outline: 1px solid; }
}
```

- The markup must add `scrollbar` to the container and `scrollbar__content` to its child: without `scrollbar__content` the constructor throws `Scrollbar: missing .scrollbar__content`, and without `scrollbar` the injected layout and the native-bar hiding do not apply.
- Options: drop `baseClass`, `activeClass` and `draggingClass`; rename the `style` values (`pill` to `primary`, `thin` to `secondary`, `rail` to `tertiary`). The old values are not aliases: any other `style` value renders as `primary`, and the constructor and `update()` log one `console.warn` per call that names the replacement for a 2.0 value. A `Scrollbar: unknown style` warning in the console after upgrading means a `style` value was missed. The `style` option owns the variant modifier: a `scrollbar--secondary` or `scrollbar--tertiary` written in the markup is replaced on init by the one `style` sets (none for `primary`) and removed on `disable()` and `destroy()`.
- SCSS: `@use ... with ($theme: neon, $width: 10px)` becomes `with ($scrollbar-theme: neon, $scrollbar-width: 10px)`; `$base-class` is gone; `sb.thin` / `sb.rail` become `sb.secondary` / `sb.tertiary`.
- Copied "minimum" blocks (nested SCSS or CSS variables): copy them again from `install.md` or the Styling panel; the old ones style classes that no longer exist.
- JS that queries the bars (`querySelector(".c--scrollbar-a__overlay[data-scrollbar-axis='y'] .c--scrollbar-a__overlay__item")`) becomes `querySelector('.scrollbar__wrapper--y .scrollbar__item')`; a check for `data-scrollbar-style` becomes a check for `data-scrollbar-init` (an active instance) or for the variant class.
- Tests and snapshots that assert the old classes need the new ones.
- Upgrade symptom: If your own rules on the old names were the only bar styles you had, after upgrading the wrappers get no width, so no bar shows while the native bar stays hidden, and JS querying the old names gets `null`.
- The `<style data-scrollbar-page>` that hides the native bar in `<head>` keeps its marker, but the page tracks no longer carry `data-scrollbar-page`: as a hook, query `.scrollbar__wrapper--page`.

## Specificity

In 3.0 the library's wrapper rules are one class level lower than in 2.0: a project rule like `.scrollbar__wrapper--y { ... }` (0,1,0) now ties with the library's base rule and load order decides, where in 2.0 the equivalent `.c--scrollbar-a__overlay` (0,1,0) lost to `.c--scrollbar-a__overlay[data-scrollbar-axis='y']` (0,2,0). Rules that used to need the attribute form to win can drop it: `.my-list > .scrollbar__wrapper--y` (0,2,0) has the same standing against the 3.0 rules as `.my-list > .c--scrollbar-a__overlay[data-scrollbar-axis='y']` (0,3,0) had against the 2.0 ones.

The modifier form `.my-list > .scrollbar__wrapper--y` (0,2,0) beats the base bar rules (0,1,0) but only ties with the secondary, tertiary, theme and corner-inset rules (all (0,2,0)). Against the secondary, tertiary and theme rules, loading your rule after the library styles is enough. The corner inset (the `bottom` of the y bar and the `right` of the x bar while both bars show) is injected at runtime, appended to the end of `<head>` after your stylesheets, so load order cannot beat it and only a stronger selector wins: in a container add the block class, `.my-list.scrollbar > .scrollbar__wrapper--y` (0,3,0); in page mode key on the body, `body[data-scrollbar-both] > .scrollbar__wrapper--y` (0,2,1). The themed tertiary rail and the auto-hide restore rules are (0,3,0) or more: against those, load order or a stronger selector decides. Example:

```css
.my-list > .scrollbar__wrapper--y { top: 48px; right: 3px; }
```
