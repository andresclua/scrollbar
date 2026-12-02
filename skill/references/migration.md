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

`--is-active` (the `activeClass` default) and `__content` keep their names. The option names are unchanged: only the default of `draggingClass` changed, from `c--scrollbar-a--is-dragging` to `c--scrollbar-a--second`. A project that passed its own `draggingClass` is not affected.

## Which names to write

Read the installed version (`node_modules/@andresclua/scrollbar/package.json`).

- `2.x`: write the 2.0 names, as the other references do.
- `1.x`: tell the user the class names differ and offer to upgrade first (confirm before running the install command) or to keep 1.x and write the 1.x names from the left column. Never mix the two sets in one proposal.

## Updating the project's own code

Search the project (`grep -rnE "__track|__thumb|is-dragging"`) and change:

```scss
// 1.x
.my-list {
  &.c--scrollbar-a__track--y { top: 48px; }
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
- If the project sets `draggingClass` to its own name, nothing to do; if it styled `c--scrollbar-a--is-dragging`, style `c--scrollbar-a--second`.

## Specificity: use the attribute form

The 2.0 bar rules key on `[data-scrollbar-axis]`: the library's overlay rules have specificity (0,2,0) and the corner inset with `axis: 'both'` has (0,3,0). The plain `.c--scrollbar-a__overlay` class is (0,1,0) and cannot override width, height, position or background; even `.my-list > .c--scrollbar-a__overlay` (0,2,0) only ties, and the injected style usually comes later. Write the override with the attribute:

```css
.my-list > .c--scrollbar-a__overlay[data-scrollbar-axis='y'] { top: 48px; right: 3px; }
```
