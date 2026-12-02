# Migrating from 1.x to 2.0

2.0.0 renamed every class the library generates to Terra's reserved BEM words. Option names did not change and neither did the behavior; there are no compatibility aliases. This file is the only place in the skill that names the 1.x classes.

## Names, 1.x to 2.0

| 1.x | 2.0.0 |
| --- | --- |
| `c--scrollbar-a__track--y` | `c--scrollbar-a__overlay[data-scrollbar-axis=y]` |
| `c--scrollbar-a__track--x` | `c--scrollbar-a__overlay[data-scrollbar-axis=x]` |
| `c--scrollbar-a__track--page` | `c--scrollbar-a__overlay[data-scrollbar-page]` (it also has `data-scrollbar-axis`) |
| `c--scrollbar-a__thumb` | `c--scrollbar-a__overlay__item` (a child of the overlay) |
| `c--scrollbar-a--is-dragging` | `c--scrollbar-a--second` |

`--is-active` (the `activeClass` default) and `__content` keep their names. The option names are unchanged: only the default of `draggingClass` changed, from `c--scrollbar-a--is-dragging` to `c--scrollbar-a--second`. The option name is the same but the styles are not: The stylesheet and the SCSS partial key on `<base>--second` (`c--scrollbar-a--second` for the default base), so a setup that passed `<base>--is-dragging` as `draggingClass` (the pattern the 1.x docs showed for a custom `baseClass`) must change it to `<base>--second` or keep your own dragging rules; otherwise the dragging colour, the grabbing cursor and the auto-hide "stay visible while dragging" rule stop applying, with no error.

## Which names to write

Read the installed version (`node_modules/@andresclua/scrollbar/package.json`).

- `2.x`: write the 2.0 names, as the other references do.
- `1.x`: tell the user the class names differ and offer to upgrade first (confirm before running the install command) or to keep 1.x and write the 1.x names from the left column. Never mix the two sets in one proposal.

## Updating the project's own code

Search the project (`grep -rnE "__track|__thumb|is-dragging"`) and change:

```scss
// 1.x
.my-list {
  > .c--scrollbar-a__track--y { top: 48px; }
  .c--scrollbar-a__thumb { box-shadow: 0 0 6px #000; }
}
// 2.0
.my-list {
  > .c--scrollbar-a__overlay[data-scrollbar-axis='y'] { top: 48px; }
  .c--scrollbar-a__overlay__item { box-shadow: 0 0 6px #000; }
}
```

- Copied "minimum" blocks (nested SCSS or CSS variables): copy them again from `install.md` or the Styling panel; the old ones style classes that no longer exist.
- JS that queries the bars (`querySelector('.c--scrollbar-a__track--y .c--scrollbar-a__thumb')`) becomes `querySelector(".c--scrollbar-a__overlay[data-scrollbar-axis='y'] .c--scrollbar-a__overlay__item")`.
- Tests and snapshots that assert the old classes need the new ones.
- `draggingClass`: if the project passed `<base>--is-dragging` (the documented 1.x pattern with a custom `baseClass`), change it to `<base>--second`, or keep its own dragging rules and its own class. If it styled `c--scrollbar-a--is-dragging`, style `c--scrollbar-a--second`.
- Upgrade symptom: If your own rules on the old names were the only bar styles you had, after upgrading the overlays get no width, so no bar shows while the native bar stays hidden, and JS querying the old names gets `null`.
- `data-scrollbar-page` also marks the `<style data-scrollbar-page>` that hides the native bar in `<head>`: as a hook, query `.c--scrollbar-a__overlay[data-scrollbar-page]`.

## Specificity: use the attribute form

The 2.0 bar rules key on `[data-scrollbar-axis]`: the library's overlay rules have specificity (0,2,0) and the corner inset with `axis: 'both'` has (0,3,0). The plain `.c--scrollbar-a__overlay` class is (0,1,0) and cannot override width, height, position or background; even `.my-list > .c--scrollbar-a__overlay` (0,2,0) only ties with the base rules and loses to the later injected style. The attribute form (0,3,0) beats the base bar rules (0,2,0) but only ties with the thin, rail, theme and corner-inset rules (all (0,3,0)): load your rule after the library styles, or add the host attribute, for example `.my-list[data-scrollbar-style] > .c--scrollbar-a__overlay[data-scrollbar-axis='y']` (0,4,0). The themed rail and the auto-hide hide and restore rules are (0,4,0), so against those the order still decides. Example:

```css
.my-list > .c--scrollbar-a__overlay[data-scrollbar-axis='y'] { top: 48px; right: 3px; }
```
