# Install the styles

Two ways to get the look of `@andresclua/scrollbar`: the compiled CSS with `--scrollbar-*` variables, or the SCSS partial that you compile inside your own project. A third option is to copy the few rules you need. The JS does the layout and hides the native bar on its own, so every path only has to paint the bar.

## CSS with variables

Use this when you want the default look, or want to change it from a stylesheet or an inline style, with no Sass in your project.

### Steps

1. Install the package with `npm install @andresclua/scrollbar`.
2. Load the stylesheet. With a bundler, import it from your entry file. Without a bundler, copy `Scrollbar.es.js` and `style.css` from `node_modules/@andresclua/scrollbar/dist/` next to your page, link the CSS and import the module by relative path, as in the second example below. A bare `@andresclua/scrollbar` import only works with a bundler: a plain `<script type="module">` fails with "Failed to resolve module specifier". There is no CDN build yet.
3. Create the instance. `width` defaults to `8` and writes `--scrollbar-width` inline on the container, which beats your stylesheet, so pass `width: null` if you want to size the bar from CSS.
4. Override the variables in your own CSS. Variables set on an element apply to the containers inside it. Variables set on `:root` must load after `style.css`, because both rules have the same specificity.
5. Optional: load `themes.css` (copy it from the same `dist/` folder when you have no bundler) and set `data-scrollbar-theme` to `light`, `dark`, `neon`, `paper` or `glass`. `themes.css` only sets `--scrollbar-thumb`, `--scrollbar-thumb-hover`, `--scrollbar-track` and `--scrollbar-track-rail`, so it needs `style.css` too, in any order. It does not set the width or the radius.
6. Use each theme's recommended style. `style.css` draws the `rail` track from `--scrollbar-track` first and `--scrollbar-track-rail` only when `--scrollbar-track` is not set. `light` and `dark` set `--scrollbar-track: transparent`, so with `style: 'rail'` their rail is invisible. `paper`, `neon` and `glass` set a visible track, so their rail shows that color, not `--scrollbar-track-rail`. The recommended styles are `pill` for `light`, `dark` and `glass`, `rail` for `neon` and `thin` for `paper`. To use `rail` with every theme, use the SCSS route with `sb.themes`, which also emits themed rail rules.

### Example

Bundler import and instance:

```js
import Scrollbar from '@andresclua/scrollbar';
import '@andresclua/scrollbar/style.css';
import '@andresclua/scrollbar/themes.css'; // optional

new Scrollbar({ element: '.c--scrollbar-a', width: null });
```

Without a bundler, put `index.html`, `Scrollbar.es.js` and `style.css` in one folder and serve it with any static server (modules do not load from `file://`):

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <link rel="stylesheet" href="./style.css" />
  </head>
  <body>
    <div class="c--scrollbar-a" style="height: 200px">
      <div class="c--scrollbar-a__content">
        <p style="height: 900px">Long content...</p>
      </div>
    </div>
    <script type="module">
      import Scrollbar from './Scrollbar.es.js';

      new Scrollbar({ element: '.c--scrollbar-a', width: null });
    </script>
  </body>
</html>
```

Markup for the bundler example. The container needs a `height` or a `max-height`, otherwise nothing overflows and no bar appears:

```html
<div class="c--scrollbar-a" style="height: 320px">
  <div class="c--scrollbar-a__content">
    <p>Long content...</p>
  </div>
</div>
```

Override the variables for one panel:

```css
.my-panel {
  --scrollbar-width: 10px;
  --scrollbar-thumb: #6d5dfc;
  --scrollbar-thumb-hover: #4a3fd1;
  --scrollbar-track: rgba(109, 93, 252, 0.12);
}
```

Or for the whole page, after `style.css`:

```css
:root {
  --scrollbar-thumb: #6d5dfc;
  --scrollbar-thumb-hover: #4a3fd1;
}
```

Your own theme follows the same pattern as the built-in ones:

```css
:root[data-scrollbar-theme='brand'],
[data-scrollbar-theme='brand'] {
  --scrollbar-thumb: #6d5dfc;
  --scrollbar-thumb-hover: #4a3fd1;
  --scrollbar-track: rgba(109, 93, 252, 0.12);
}
```

Turn a theme on with the attribute. For a page scrollbar (`element: 'body'`) put it on `<html>`:

```html
<html lang="en" data-scrollbar-theme="neon">
```

Switch it at runtime:

```js
document.documentElement.dataset.scrollbarTheme = 'dark';
```

### How to check it works

- The container has `data-scrollbar-style="pill"` (the default `style`). With `autoHide: true` it also has `data-scrollbar-autohide="true"`.
- The container has a child `div.c--scrollbar-a__overlay[data-scrollbar-axis="y"]` that holds a `div.c--scrollbar-a__overlay__item` with `aria-hidden="true"`. If the content does not overflow, the overlay has the `hidden` attribute instead of being drawn.
- The native bar is gone and a rounded gray thumb follows the scroll position. It gets darker on hover and while you drag it.
- `getComputedStyle(document.documentElement).getPropertyValue('--scrollbar-thumb')` is not empty. With a theme set on `<html>` it returns that theme's thumb color.
- On touch devices nothing changes by default, because `disableTouch` is `true`.

## SCSS (nested, partial)

Use this when your project already compiles Sass. The package ships a partial that emits the same nested BEM rules you would write by hand, with your own values compiled in.

### Steps

1. Install the package with `npm install @andresclua/scrollbar`.
2. Make Sass resolve `@andresclua/scrollbar/scss`, see the table below.
3. Write a stylesheet that does `@use '@andresclua/scrollbar/scss' as sb with (...)` and includes the blocks you want. Import it once from your entry file. Configure the module once, in the first file that loads it: if another file already loaded it with a plain `@use`, a later `@use ... with (...)` fails with `This module was already loaded, so it can't be configured using "with"`.
4. Use the markup below and create the instance. Pass `width: null`, and do not pass `thumbColor` or `trackColor`: your SCSS owns the look.
5. Optional: pick a built-in `$theme` at compile time, or include `sb.themes` to switch themes at runtime with `data-scrollbar-theme`.

| Environment | What to do | Status |
| --- | --- | --- |
| Vite | Nothing. `@use '@andresclua/scrollbar/scss'` resolves from `node_modules`. | Built with Vite 5.4 and Sass 1.108, with the default Sass API and with `api: 'modern-compiler'`. |
| Sass CLI | `sass --load-path=node_modules src/scrollbar.scss dist/scrollbar.css` | Run with Sass 1.108. |
| Sass CLI with the `pkg:` importer | Write `@use 'pkg:@andresclua/scrollbar/scss'` and run `sass --pkg-importer=node src/scrollbar.scss`. | Run with Sass 1.108. Vite does not enable `pkg:` by default: the build fails with "Can't find stylesheet to import". |
| Other bundlers (webpack with sass-loader, Next, Nuxt, Astro) | If `@use` is not found, add `node_modules` to that tool's Sass load paths. | Not tested in this repo. No framework-specific configuration is given here. |

### Configuration

Pass values with `with (...)`. Every variable has a default:

| Variable | Default | Purpose |
| --- | --- | --- |
| `$base-class` | `'c--scrollbar-a'` | Base BEM class. Must match the `baseClass` option. |
| `$theme` | `null` | Start from a built-in theme: `light`, `dark`, `neon`, `paper` or `glass`. An explicit value you pass still wins over the theme. An unknown name stops the compile with an error. |
| `$width` | `8px` | Bar thickness. |
| `$radius` | `999px` | Corner radius of track and thumb. |
| `$thumb` | `rgba(128, 128, 128, 0.55)` | Thumb color. |
| `$thumb-hover` | `rgba(128, 128, 128, 0.8)` | Thumb color on hover and while dragging. |
| `$track` | `transparent` | Track color. |
| `$track-rail` | `rgba(128, 128, 128, 0.18)` | Track color for `style: 'rail'`. |

### Blocks

Each block is a mixin. Include only what you use:

| Mixin | Emits | Needed when |
| --- | --- | --- |
| `sb.base` | Track size and color, thumb color, hover and dragging. | Always. |
| `sb.thin` | Half-width tracks under `[data-scrollbar-style='thin']`. | You use `style: 'thin'`. |
| `sb.rail` | A visible track under `[data-scrollbar-style='rail']`. | You use `style: 'rail'`. |
| `sb.autohide` | Fades the tracks out when idle. | You use `autoHide: true`. |
| `sb.reduced-motion` | Turns the transitions off under `prefers-reduced-motion: reduce`. | You want it. Recommended. |
| `sb.css-mode` | `scrollbar-color` and a `::-webkit-scrollbar` fallback for the native bar. | You use `mode: 'css'`. |
| `sb.all` | All of the above, in cascade order. | You want everything. |

`sb.thin` and `sb.rail` take an optional `$fixed` argument. `sb.thin(true)` drops the `data-scrollbar-style` scope so the rule always applies.

### Themes

- **Fixed at compile time.** `with ($theme: neon)` sets the default values of the variables above to that theme. This is the only route that also applies the theme's width and radius.
- **Switchable at runtime.** `@include sb.themes` must come after `@include sb.all` (or after the individual block mixins): the themed hover, dragging and rail rules have the same specificity as the base ones, so the later rule wins. It emits one rule set per theme, keyed on `[data-scrollbar-theme='name']` and written with literal values. It sets the thumb, thumb hover, track and rail track colors, not the width or radius. The attribute can sit on the container or on an ancestor. For a page scrollbar put it on `<html>`. With `sb.themes` use one runtime theme per subtree: every theme rule has the same specificity, so when themes are nested the one that comes later in the stylesheet wins, not the nearest ancestor. Nested different themes need `themes.css` (its variables inherit) or a compile-time `$theme` per component. `sb.themes` covers the custom-bar modes (`native`, `simulated`) only: for `mode: 'css'` use `themes.css` or a compile-time `$theme`.
- **Recommended style.** Each theme names a `style` (for example `rail` for `neon`). No CSS is generated from it. Apply it from JS with `scrollbar.update({ style: 'rail' })`.

### Example

Your stylesheet, for example `src/scrollbar.scss`:

```scss
@use '@andresclua/scrollbar/scss' as sb with (
  $thumb: #6d5dfc,
  $thumb-hover: #4a3fd1,
  $track-rail: rgba(109, 93, 252, 0.12),
  $width: 10px
);

@include sb.all;
```

Only some blocks:

```scss
@use '@andresclua/scrollbar/scss' as sb;

@include sb.base;
@include sb.thin;
@include sb.autohide;
@include sb.reduced-motion;
```

Start from a built-in theme and override one value:

```scss
@use '@andresclua/scrollbar/scss' as sb with (
  $theme: neon,
  $thumb: #ffffff
);

@include sb.all;
```

Runtime switching with an attribute:

```scss
@use '@andresclua/scrollbar/scss' as sb;

@include sb.all;
@include sb.themes;
```

```html
<html lang="en" data-scrollbar-theme="dark">
```

Markup and instance. The container needs a `height` or `max-height`:

```html
<div class="c--scrollbar-a" style="max-height: 320px">
  <div class="c--scrollbar-a__content">
    <p>Long content...</p>
  </div>
</div>
```

```js
import Scrollbar from '@andresclua/scrollbar';
import './scrollbar.scss';

new Scrollbar({ element: '.c--scrollbar-a', style: 'pill', width: null });
```

### Why not `thumbColor`, `trackColor` and `width`

Those options only write `--scrollbar-thumb`, `--scrollbar-track` and `--scrollbar-width` inline on the container. SCSS compiled with literal values never reads them, so they do nothing. If you compile `var(--scrollbar-*)` values yourself, the inline values win over your stylesheet. Keep colors and size in the SCSS. With `axis: 'both'` the corner gap of the two tracks is computed from `--scrollbar-width` with an `8px` fallback, so set that variable in your CSS if your `$width` is not `8px`.

### How to check it works

- Compile the stylesheet. The output has rules such as `.c--scrollbar-a__overlay__item { background: ... }` with your values. If Sass reports "Can't find stylesheet to import", go back to step 2.
- In the browser the container has `data-scrollbar-style="pill"` (or the style you passed), plus `data-scrollbar-autohide="true"` when `autoHide` is on.
- The container has a `div.c--scrollbar-a__overlay[data-scrollbar-axis="y"]` with a `div.c--scrollbar-a__overlay__item` inside. The thumb shows your colors.
- The native bar is gone and the thumb follows the scroll position.
- With `sb.themes`, changing the attribute (`document.documentElement.dataset.scrollbarTheme = 'neon'`) recolors the thumb and the track immediately.

## Copy the minimum

Use this when you want no package styles and no Sass in your build: paste a few rules into your own file. The text below is exactly what the Styling panel generates for the minimum selection (the always-included `base` block, no theme), in two of its formats. A test compares them to the panel's output, so they cannot drift.

### Steps

1. Open the Styling panel in the API page of the site, press "Minimum only" (it keeps just `base`, which is always included), and choose a format: "Nested SCSS" or "CSS variables". Or copy one of the two blocks below, which are the same text.
2. Paste it into your own stylesheet. Nested SCSS: edit the `$` variables at the top and compile it with your Sass. CSS variables: edit the `:root` values, or override the `--scrollbar-*` variables elsewhere, and pass `width: null` so the JS does not write `--scrollbar-width` inline.
3. Add other blocks only if you need them, from the same panel.

What you do not need to write:

- **Layout.** The JS injects `position: relative; overflow: hidden` and a flex column on the container, and makes `__content` fill it with `overflow: auto`. These rules use `:where()`, so yours still win.
- **Hiding the native bar.** The JS hides it on the active container (and on `html` in page mode).
- **Overlay and thumb positioning.** The JS injects `position: absolute` for the overlays (the bars) and their `__overlay__item` thumbs, and `position: fixed` for the page overlays. The bar rules are keyed on the axis attribute and are not zero-specificity: to move or resize a bar, override with the attribute form, for example `.my-list > .c--scrollbar-a__overlay[data-scrollbar-axis='y'] { top: 48px; }`. The plain `__overlay` class is too weak. The attribute form (0,3,0) beats the base bar rules (0,2,0) but only ties with the thin, rail, theme and corner-inset rules (all (0,3,0)): load your rule after the library styles, or add the host attribute, for example `.my-list[data-scrollbar-style] > .c--scrollbar-a__overlay[data-scrollbar-axis='y']` (0,4,0).

`base` still includes `z-index` for the page overlay (`__overlay[data-scrollbar-page]`), which the JS also injects. It is a harmless duplicate, kept so the partial works on its own. The `transition: opacity` on the tracks only matters with `autoHide`.

### Example

Nested SCSS (the Styling panel's "Nested SCSS", minimum selection):

```scss
// Configuration
$base-class: 'c--scrollbar-a';
$width: 8px;
$radius: 999px;
$thumb: rgba(128, 128, 128, 0.55);
$thumb-hover: rgba(128, 128, 128, 0.8);
$track: transparent;
$track-rail: rgba(128, 128, 128, 0.18);

// Base look
$b: '.#{$base-class}';

#{$b} {
    &__overlay {
        &[data-scrollbar-axis='y'],
        &[data-scrollbar-axis='x'] {
            &[hidden] {
                display: none;
            }
            background: $track;
            border-radius: $radius;
            transition: opacity 0.2s ease;
        }

        &[data-scrollbar-axis='y'] {
            width: $width;
        }

        &[data-scrollbar-axis='x'] {
            height: $width;
        }

        &[data-scrollbar-page] {
            z-index: 2147483000;
        }

        &__item {
            background: $thumb;
            border-radius: $radius;
            cursor: grab;
            transition: background-color 0.2s ease;

            &:hover,
            #{$b}--second & {
                background: $thumb-hover;
            }

            #{$b}--second & {
                cursor: grabbing;
            }
        }
    }
}
```

CSS variables (the Styling panel's "CSS variables", minimum selection):

```css
/* Variables read: --scrollbar-track, --scrollbar-radius, --scrollbar-width, --scrollbar-thumb, --scrollbar-thumb-hover. Without a default, with a fallback inside the rules: --scrollbar-track. */
/* The JS writes --scrollbar-width inline unless you pass width: null, so a CSS width only applies with width: null. */
:root {
  --scrollbar-width: 8px;
  --scrollbar-thumb: rgba(128, 128, 128, 0.55);
  --scrollbar-thumb-hover: rgba(128, 128, 128, 0.8);
  --scrollbar-radius: 999px;
}

.c--scrollbar-a__overlay[data-scrollbar-axis=y][hidden], .c--scrollbar-a__overlay[data-scrollbar-axis=x][hidden] {
  display: none;
}
.c--scrollbar-a__overlay[data-scrollbar-axis=y], .c--scrollbar-a__overlay[data-scrollbar-axis=x] {
  background: var(--scrollbar-track, transparent);
  border-radius: var(--scrollbar-radius);
  transition: opacity 0.2s ease;
}
.c--scrollbar-a__overlay[data-scrollbar-axis=y] {
  width: var(--scrollbar-width);
}
.c--scrollbar-a__overlay[data-scrollbar-axis=x] {
  height: var(--scrollbar-width);
}
.c--scrollbar-a__overlay[data-scrollbar-page] {
  z-index: 2147483000;
}
.c--scrollbar-a__overlay__item {
  background: var(--scrollbar-thumb);
  border-radius: var(--scrollbar-radius);
  cursor: grab;
  transition: background-color 0.2s ease;
}
.c--scrollbar-a__overlay__item:hover, .c--scrollbar-a--second .c--scrollbar-a__overlay__item {
  background: var(--scrollbar-thumb-hover);
}
.c--scrollbar-a--second .c--scrollbar-a__overlay__item {
  cursor: grabbing;
}
```

```js
import Scrollbar from '@andresclua/scrollbar';

new Scrollbar({ element: '.c--scrollbar-a', width: null });
```

Without a bundler, import the module by relative path as in the CSS section.

### How to check it works

- The container has `data-scrollbar-style="pill"` and a `div.c--scrollbar-a__overlay[data-scrollbar-axis="y"]` with a `div.c--scrollbar-a__overlay__item`.
- The track is 8px wide and the thumb is gray, rounded and darker on hover. The native bar is gone.
- Without `autoHide` the bar stays visible. If the content does not overflow, the track has the `hidden` attribute.
- If you copy only `base`, the `thin`, `rail` and `autohide` looks are not styled. That is expected.

## Which path to choose

### Steps

Answer the questions in order and stop at the first yes.

| Question | Path |
| --- | --- |
| Do you want no Sass and no package stylesheet at all? | Copy the minimum |
| Do you have no bundler at all (a plain HTML page)? | CSS with variables, with `Scrollbar.es.js` and `style.css` copied and imported by relative path |
| Does your project already compile Sass, and do you want the rules in your own SCSS? | SCSS (nested, partial) |
| Do you want to change colors from CSS, or per container with an inline style? | CSS with variables |
| Do you want the default look as fast as possible? | CSS with variables |

For switching themes at runtime, both routes work: `themes.css` with `data-scrollbar-theme` on the CSS path, and `@include sb.themes` on the SCSS path (custom-bar modes only, see "Themes" above).

### Example

Read the value the page actually uses. `style.css` and the copied CSS-variables block both define `--scrollbar-thumb` on `:root`; the SCSS partial and the copied nested SCSS write literal values and define none:

```js
const thumb = getComputedStyle(document.documentElement).getPropertyValue('--scrollbar-thumb');
console.log(thumb ? 'CSS variables (style.css or the copied variables block)' : 'literal values (SCSS partial or the copied nested SCSS)');
```

### How to check it works

- The console line above prints the variables line after you import `style.css` or paste the CSS-variables block (it cannot tell those two apart), and the literal-values line when you only compiled the partial or pasted the nested SCSS.
- Whatever the path, the markup contract is the same: `.c--scrollbar-a` with one `.c--scrollbar-a__content` child.

## Common mistakes

### Steps

Look for the symptom, then apply the fix.

| Symptom | Cause and fix |
| --- | --- |
| Scrolling works but no bar is visible. | The JS hides the native bar and draws the tracks, but without a style they have no size or color. Import `style.css`, compile the SCSS partial, or paste the minimum block. |
| Styles are missing after setting `baseClass`. | `style.css` only targets `c--scrollbar-a`. With SCSS set `$base-class` to the same string as `baseClass`. Pass `activeClass` and `draggingClass` too (`<base>--second`): their defaults do not follow `baseClass`. Use a dedicated block for `baseClass`, not one that already has `__overlay` elements or a `--second` variant: the project's own `__overlay` rules would style the library's overlays too (the injected positioning only matches overlays that carry `data-scrollbar-axis`), and `--second` is removed from the container when a drag ends. |
| `thumbColor`, `trackColor` or `width` seem ignored, or fight your CSS. | They write inline variables, see "Why not" above. Leave the two colors `null` and pass `width: null` when your own SCSS or CSS owns the look. |
| The theme does nothing, or its hover or rail color is wrong. | `data-scrollbar-theme` must be on the container or on one of its ancestors, and for a page scrollbar on `<html>`. On a sibling or a child of the container it never matches. The base styles must be loaded too. With SCSS, include `sb.themes` and put it after `sb.all` or the block mixins. |
| `sb.themes` does nothing for `mode: 'css'`, or two nested themes show the wrong colors. | `sb.themes` covers the custom-bar modes (`native`, `simulated`) only: for `mode: 'css'` use `themes.css` or a compile-time `$theme`. With `sb.themes` use one runtime theme per subtree: every theme rule has the same specificity, so when themes are nested the one that comes later in the stylesheet wins, not the nearest ancestor. Nested different themes need `themes.css` (its variables inherit) or a compile-time `$theme` per component. |
| The rail color is lost with `sb.themes` while the `style` stays `pill`. | Do not combine the fixed mixins `sb.thin(true)` / `sb.rail(true)` with `sb.themes` while the JS `style` stays `pill`: the themed track rule beats the unscoped fixed rail rule, so the rail color is lost; use the keyed (non-fixed) mixins with `sb.themes`. |
| A theme with `style: 'rail'` shows no track. | With `themes.css`, `light` and `dark` set a transparent `--scrollbar-track`, which `style.css` reads before `--scrollbar-track-rail`. Use the theme's recommended style (`pill` for them), or the SCSS `sb.themes` mixin. |
| No bar appears on a container. | The container has no `height` or `max-height` (or no width for `axis: 'x'`), so nothing overflows. |
| A `<script>` or `<link>` to a CDN does not work. | There is no CDN build yet. Install the package and import it, or copy `dist/style.css` from `node_modules`. |

Example with a custom base class. The SCSS and the options use the same names:

```scss
@use '@andresclua/scrollbar/scss' as sb with ($base-class: 'my-scroll');

@include sb.all;
```

```js
new Scrollbar({
  element: '.my-scroll',
  baseClass: 'my-scroll',
  activeClass: 'my-scroll--is-active',
  draggingClass: 'my-scroll--second',
  width: null,
});
```

### How to check it works

Paste this in the console on a page with one container:

```js
const el = document.querySelector('.c--scrollbar-a');
const track = el.querySelector(':scope > .c--scrollbar-a__overlay[data-scrollbar-axis="y"]');
console.log(el.dataset.scrollbarStyle); // "pill": the instance is active
console.log(track && !track.hidden); // true: the content overflows the container
console.log(getComputedStyle(track.firstElementChild).backgroundColor); // not "rgba(0, 0, 0, 0)": a style is loaded
```

If the first line prints `undefined`, the instance did not start (wrong selector, or a touch device with `disableTouch: true`). If the second prints `false`, fix the container height. If the third prints `rgba(0, 0, 0, 0)`, no style reaches the thumb.
