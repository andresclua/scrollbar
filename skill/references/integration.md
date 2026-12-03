# Integration recipes

Every recipe follows the same four rules, which come from the library itself:

1. **Create the instance on the client only.** Importing the module is safe on the server (it does not touch `window` or `document` at import time); the constructor needs the DOM. Use the framework's mount hook.
2. **Destroy it when the owner unmounts.** `destroy()` removes the tracks and listeners and calls `onDestroy`. A second call does nothing.
3. **Call `update({})` after injecting content.** The instance does not observe added children.
4. **Keep the markup contract.** Container `.scrollbar` (the class names are fixed; add the project's own class next to it) with exactly one direct child `.scrollbar__content`, and a `height` or `max-height` on the container (a width for `axis: 'x'`). Page mode (`element: 'body'`) needs no markup.

Load the styles once, globally, with the route chosen in [install.md](install.md) and [scss-blocks.md](scss-blocks.md). With the user's own SCSS or copied CSS, pass `width: null` and no `thumbColor` / `trackColor`.

Status: the vanilla recipe follows the readme and the package's tests. The framework recipes (Vue 3, Nuxt 3, React, Next, Astro, WordPress) are **patterns, not tested in this repo**: they use only the library's public API and each framework's standard lifecycle, but no project of that framework was built to check them. Say so to the user when you propose one.

## Contents

- [Vanilla (bundler)](#vanilla-bundler)
- [Vanilla (no bundler)](#vanilla-no-bundler)
- [Vue 3](#vue-3)
- [Nuxt 3](#nuxt-3)
- [React](#react)
- [Next.js (App Router)](#nextjs-app-router)
- [Astro](#astro)
- [WordPress](#wordpress)
- [Projects with their own JS pattern](#projects-with-their-own-js-pattern)

## Vanilla (bundler)

One container:

```js
import Scrollbar from '@andresclua/scrollbar';
import './scrollbar.scss';

const scrollbar = new Scrollbar({ element: '.scrollbar', style: 'secondary', autoHide: true, width: null });
```

Every container on the page (a selector string only takes the first match):

```js
import Scrollbar from '@andresclua/scrollbar';

const scrollbars = [...document.querySelectorAll('.scrollbar')].map(
  (el) => new Scrollbar({ element: el, width: null })
);
```

After injecting content into a container:

```js
function appendItems(scrollbar, list, html) {
  list.insertAdjacentHTML('beforeend', html);
  scrollbar.update({});
}
```

Module scripts run after the document is parsed, so the elements exist. In a classic script placed in `<head>`, wait for `DOMContentLoaded`.

## Vanilla (no bundler)

Copy `Scrollbar.es.js` and `style.css` from `node_modules/@andresclua/scrollbar/dist/` next to the page and import by relative path. The full page is in [install.md](install.md), section "CSS with variables". A bare `@andresclua/scrollbar` import only works with a bundler.

## Vue 3

A wrapper component. `onMounted` only runs in the browser.

```vue
<script setup>
import { ref, onMounted, onBeforeUnmount, onUpdated } from 'vue';
import Scrollbar from '@andresclua/scrollbar';

const props = defineProps({ maxHeight: { type: String, default: '320px' } });
const root = ref(null);
let scrollbar = null;

onMounted(() => {
  scrollbar = new Scrollbar({ element: root.value, style: 'secondary', autoHide: true, width: null });
});

// Slot content changed: recompute the thumb.
onUpdated(() => scrollbar?.update({}));

onBeforeUnmount(() => {
  scrollbar?.destroy();
  scrollbar = null;
});
</script>

<template>
  <div ref="root" class="scrollbar" :style="{ maxHeight: props.maxHeight }">
    <div class="scrollbar__content">
      <slot />
    </div>
  </div>
</template>
```

Load the SCSS once from `main.js` (`import './styles/scrollbar.scss';`) or from the global stylesheet. Keep `class` on the container static: the library adds the variant (`scrollbar--secondary`, `scrollbar--tertiary`) and state (`scrollbar--is-scrolling`, `scrollbar--is-active`) classes to it at runtime, and a bound `class` that re-renders can drop them.

## Nuxt 3

Same component as Vue 3, in `components/` (Nuxt auto-imports it). `onMounted` does not run during SSR, and the top-level import is safe on the server.

Global stylesheet in `nuxt.config.ts`:

```ts
export default defineNuxtConfig({
  css: ['~/assets/scss/scrollbar.scss'],
});
```

`assets/scss/scrollbar.scss` holds the `@use '@andresclua/scrollbar/scss' as sb ...` and the blocks. If `css` already lists a global stylesheet, do not add a second entry: create a partial (`_scrollbar.scss`) and load it from that stylesheet the way it loads its other partials. Nuxt compiles SCSS with Vite, which resolved the `@use` from `node_modules` in this repo's Vite test; with Nuxt it is untested. The project needs `sass` installed as a dev dependency.

Page scrollbar: a client-only plugin (the `.client` suffix keeps it off the server). The instance lives as long as the app, so no `destroy()` is needed.

```ts
// plugins/scrollbar.client.ts
import Scrollbar from '@andresclua/scrollbar';

export default defineNuxtPlugin(() => {
  const scrollbar = new Scrollbar({ element: 'body', style: 'secondary', autoHide: true, width: null });
  return { provide: { scrollbar } };
});
```

Components reach it with `const { $scrollbar } = useNuxtApp();`, for example to call `$scrollbar.update({ style: 'tertiary' })`.

Theme attribute on `<html>` for the page scrollbar:

```ts
export default defineNuxtConfig({
  app: { head: { htmlAttrs: { 'data-scrollbar-theme': 'neon' } } },
});
```

## React

```jsx
import { useEffect, useRef } from 'react';
import Scrollbar from '@andresclua/scrollbar';

export default function ScrollArea({ children, maxHeight = 320 }) {
  const root = useRef(null);
  const scrollbar = useRef(null);

  useEffect(() => {
    scrollbar.current = new Scrollbar({ element: root.current, style: 'secondary', autoHide: true, width: null });
    return () => {
      scrollbar.current.destroy();
      scrollbar.current = null;
    };
  }, []);

  // Content changed: recompute the thumb.
  useEffect(() => {
    scrollbar.current?.update({});
  }, [children]);

  return (
    <div ref={root} className="scrollbar" style={{ maxHeight }}>
      <div className="scrollbar__content">{children}</div>
    </div>
  );
}
```

In development `StrictMode` runs the effect twice (mount, cleanup, mount); `destroy()` then a new instance on the same element is supported. Keep `className` on the container static, for the same reason as in Vue.

## Next.js (App Router)

The React component above, with `'use client';` as its first line. Server components can render it.

```jsx
'use client';

import { useEffect } from 'react';
import Scrollbar from '@andresclua/scrollbar';

// Page scrollbar: render <PageScrollbar /> once in app/layout.
export default function PageScrollbar() {
  useEffect(() => {
    const scrollbar = new Scrollbar({ element: 'body', mode: 'simulated', style: 'secondary', width: null });
    return () => scrollbar.destroy();
  }, []);
  return null;
}
```

Styles: import the SCSS file from `app/layout` (Next needs `sass` installed). If Sass reports "Can't find stylesheet to import" for `@andresclua/scrollbar/scss`, add `node_modules` to `sassOptions.includePaths` in `next.config`. Put `data-scrollbar-theme` on the `<html>` element that `app/layout` renders.

## Astro

The component renders static HTML; the `<script>` runs in the browser once per page.

```astro
---
import '../styles/scrollbar.scss';
const { maxHeight = '320px' } = Astro.props;
---
<div class="scrollbar" style={`max-height: ${maxHeight}`}>
  <div class="scrollbar__content">
    <slot />
  </div>
</div>

<script>
  import Scrollbar from '@andresclua/scrollbar';

  document.querySelectorAll<HTMLElement>('.scrollbar').forEach((el) => {
    new Scrollbar({ element: el, width: null });
  });
</script>
```

With Astro view transitions the script does not run again after a navigation: create the instances on `astro:page-load` and destroy them on `astro:before-swap`. The router component is `<ClientRouter />` in Astro 5 and `<ViewTransitions />` in earlier versions (Astro's v5 upgrade guide: same component, renamed); use the name the project already imports.

```astro
<script>
  import Scrollbar from '@andresclua/scrollbar';

  let scrollbars: Scrollbar[] = [];
  document.addEventListener('astro:page-load', () => {
    scrollbars = [...document.querySelectorAll<HTMLElement>('.scrollbar')].map(
      (el) => new Scrollbar({ element: el, width: null })
    );
  });
  document.addEventListener('astro:before-swap', () => {
    scrollbars.forEach((s) => s.destroy());
    scrollbars = [];
  });
</script>
```

## WordPress

If the theme already has a bundler (Vite, webpack), use the vanilla bundler recipe in the theme's entry file. If the theme has no `package.json`, see "No `package.json`" in SKILL.md to get the files.

Without a bundler, copy `Scrollbar.es.js` and `style.css` (and `themes.css` for a built-in theme) from `node_modules/@andresclua/scrollbar/dist/` into the theme, for example `assets/scrollbar/`, add an init module next to them, and enqueue them. These are the CSS-with-variables route: leave `thumbColor` and `trackColor` at `null` when a theme is used. `wp_enqueue_script_module` needs WordPress 6.5 or later. The PHP is a pattern, not tested in this repo (no PHP runtime here); the JS is the library's normal API.

Containers, every `.scrollbar` in the page:

```js
// assets/scrollbar/init.js
import Scrollbar from './Scrollbar.es.js';

document.querySelectorAll('.scrollbar').forEach((el) => {
  new Scrollbar({ element: el });
});
```

Whole page with a theme (no markup needed; the tracks are added to `body`). Setting the attribute from JS before the constructor is enough: the tracks only exist once the script runs, so nothing is painted with the wrong colors first.

```js
// assets/scrollbar/init.js
import Scrollbar from './Scrollbar.es.js';

document.documentElement.dataset.scrollbarTheme = 'neon';
new Scrollbar({ element: 'body', style: 'tertiary' });
```

Use the theme's recommended style (`tertiary` for `neon`, see [themes.md](themes.md)): with `themes.css`, `tertiary` is invisible for `light` and `dark`.

Enqueue. The version argument is only a cache buster: use the file's modification time (or the theme's version), not a hard-coded library version. The library version is whatever you copied, as recorded in `node_modules/@andresclua/scrollbar/package.json`.

```php
// functions.php
add_action('wp_enqueue_scripts', function () {
    $dir = 'assets/scrollbar/';
    $ver = function ($file) use ($dir) {
        return (string) filemtime(get_theme_file_path($dir . $file));
    };

    wp_enqueue_style('scrollbar', get_theme_file_uri($dir . 'style.css'), [], $ver('style.css'));
    wp_enqueue_style('scrollbar-themes', get_theme_file_uri($dir . 'themes.css'), ['scrollbar'], $ver('themes.css'));
    wp_enqueue_script_module('scrollbar-init', get_theme_file_uri($dir . 'init.js'), [], $ver('init.js'));
});
```

Alternative to setting the theme from JS: put the attribute on `<html>` from PHP with the `language_attributes` filter, which WordPress documents as filtering the attributes printed in the `html` tag. It only works if the theme prints `<html <?php language_attributes(); ?>>`.

```php
// functions.php
add_filter('language_attributes', function ($output) {
    return $output . ' data-scrollbar-theme="neon"';
});
```

The page then starts with, for example, `<html lang="en-US" data-scrollbar-theme="neon">`, which `themes.css` matches.

With `style.css` the default `width: 8` is fine; pass `width: null` only if the theme's CSS sets `--scrollbar-width`. Copied files do not update with `npm update`: copy them again after upgrading.

## Projects with their own JS pattern

If the project wraps libraries in its own structure (for example handler classes registered in one file, with `init` / `destroy` methods), follow it: create the instance where the pattern initializes, keep it on the handler, and call `destroy()` in the pattern's teardown. Read one existing handler and copy its shape; do not invent a new structure.

## Terra (Punky) projects

The library has its own BEM block, `scrollbar`, not a Terra component name. Put the project's component class next to it, as with SliderKit: the markup carries both, and the project's `_c--scrollbar-a.scss` styles the library's names from the sibling class.

```html
<div class="c--scrollbar-a scrollbar">
  <div class="scrollbar__content">...</div>
</div>
```

```scss
.c--scrollbar-a {
    max-height: 320px;

    > .scrollbar__wrapper--y {
        top: 8px;
        bottom: 8px;
    }

    &.scrollbar--is-active .scrollbar__item {
        background: #4a3fd1;
    }
}
```

`stylelint-terra` reports the library's names (`__wrapper--y`, `--is-active`, `--secondary`) because they are not Terra reserved words. Propose adding `'scrollbar'` to the flexible list in `stylelint-terra/flexible.mjs`, as Punky already does for `slider` (list the file in the proposal; never edit it without approval):

```js
export const flexible = () => {
   return ['content', 'table', 'slider', 'scrollbar'];
}
```

With that line the component file lints with no errors. Init it like any other handler: `new Scrollbar({ element: el, width: null })` for each `.c--scrollbar-a`.
