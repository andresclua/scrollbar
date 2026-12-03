---
name: scrollbar
description: Install, configure and style the @andresclua/scrollbar library (custom scrollbars for containers or the whole page) in the user's project, step by step and with their approval. Use it whenever the user wants a custom scrollbar with @andresclua/scrollbar, wants to install or configure it, set up its SCSS partial or its CSS with variables, pick a theme (light, dark, neon, paper, glass) or their own colors, choose options such as mode (native, css, simulated), axis, style (primary, secondary, tertiary), autoHide or page mode, or wire it into Vue, Nuxt, React, Next.js, Astro, WordPress or vanilla JS. Also use it when the user asks what the library's options or methods do, or when an existing setup of this library looks wrong (no bar, wrong colors, thumb size off after loading content).
---

# Scrollbar

Set up `@andresclua/scrollbar` in the user's project with a human in the loop: detect what you can, ask one question per turn, propose the exact files, wait for approval, then write only what was approved.

The library draws a custom thumb over a container (`.scrollbar` with one `.scrollbar__content` child) or over the page (`element: 'body'`). The JS handles layout and hides the native bar; the styles (CSS with variables, or the SCSS partial) only paint the bar. This skill and its references use the 3.x class names: the `scrollbar` block, `scrollbar__wrapper` (`--y`, `--x`, `--page`), `scrollbar__item`, the variants `scrollbar--secondary` / `--tertiary` and the states `scrollbar--is-scrolling` / `scrollbar--is-active`. The class names are fixed. 2.x and 1.x installs use other names, see the version check in step 1 and [references/migration.md](references/migration.md).

## References

Read a reference only when the step needs it.

| File | Read when |
| --- | --- |
| [references/install.md](references/install.md) | Choosing or explaining the styling route (CSS with variables, SCSS partial, copy the minimum), making Sass resolve the `@use`, the no-bundler setup, "how to check it works" and the common mistakes. |
| [references/options.md](references/options.md) | Choosing constructor options and their defaults, or explaining a method (`update`, `scrollTo`, `disable`, `enable`, `destroy`). |
| [references/scss-blocks.md](references/scss-blocks.md) | Writing the SCSS: which block mixins the chosen options need, configuration variables, `$fixed`, the theme mixins and `sb.theme()`. |
| [references/themes.md](references/themes.md) | The user wants a built-in theme or runtime theme switching: values, recommended `style`, SCSS and CSS usage, page mode. |
| [references/integration.md](references/integration.md) | Writing the JS for the detected framework: client-only init, SSR guard, `destroy()` on unmount, `update({})` after new content. |
| [references/pitfalls.md](references/pitfalls.md) | Checking a proposal before showing it, or diagnosing a problem the user reports. |
| [references/migration.md](references/migration.md) | The installed version is 2.x or 1.x, or the user's CSS, SCSS or JS names the 2.x or 1.x classes or options, or asks how to upgrade to 3.0. |

## Only a question?

If the user only asks a question or wants an explanation ("what options does it have?", "what does `simulated` do?", "why is there no bar?"), answer it and **do not start the workflow**. Options and methods come from [references/options.md](references/options.md), checked against the installed `node_modules/@andresclua/scrollbar/dist/index.d.ts` when it exists (the installed file wins; mention any mismatch). Problems come from [references/pitfalls.md](references/pitfalls.md). Do not edit files. End with one line offering to set it up or fix it.

## Rules

- **Never touch a file outside the approved list.** No drive-by edits, no reformatting, no new config files that were not shown.
- **Never run a command that changes the project before approval.** Reading files is fine. Approval comes from the step 4 proposal, with one exception: an explicit "yes, install it" to the install offer in step 1 approves exactly that install command and what it changes (`package.json`, the lockfile, `node_modules`). Those still appear in step 4's file list, marked as done. Everything else waits for step 4. In the no-`package.json` question, choosing option 1 is the user's explicit "yes" to `npm init -y` and the install that follows: it approves exactly those commands and what they change (`package.json`, `package-lock.json`, `node_modules`), listed in step 4 as done. Option 2, installing outside the project, must ask the user for the location (no default) before any write.
- **Never invent options, defaults, mixins, themes or behaviors.** The sources are these references and the installed package (`dist/index.d.ts`, `readme.md`, `scss/`). If something is not there, it does not exist: say so.
- **With the user's own SCSS or copied CSS, never pass `thumbColor`, `trackColor` or `width`.** Pass `width: null` so the size comes from the stylesheet. Those options only write inline `--scrollbar-*` variables, which literal SCSS values never read. They are only for the `style.css` route.
- **The class names are fixed.** The markup carries `scrollbar` and `scrollbar__content`; never invent a class option. The `style` option owns the variant modifier: a `scrollbar--secondary` or `scrollbar--tertiary` written in the markup is replaced on init by the one `style` sets (none for `primary`) and removed on `disable()` and `destroy()`. To fit a naming convention, add the project's own class next to `scrollbar` (in a Terra project `c--scrollbar-a scrollbar`, plus `'scrollbar'` in `stylelint-terra/flexible.mjs`: `return ['content', 'table', 'slider', 'scrollbar'];`; see [references/integration.md](references/integration.md)).
- **Converse in the user's language.** Code, comments and file contents follow the project's language and conventions (English when there is no signal).
- **Mark framework recipes as untested patterns** when you propose them (see [references/integration.md](references/integration.md)).
- **No CDN links.** The library is installed from npm or copied from `node_modules`.

## Workflow

### 1. Detect (do not ask)

Read the project and note the answers. Ask nothing in this step.

- **Framework.** From `package.json` dependencies and config files: `nuxt` / `nuxt.config.*` → Nuxt; `next` / `next.config.*` → Next.js (App Router if there is an `app/` folder); `astro` / `astro.config.*` → Astro; `vue` → Vue 3; `react` → React; a `style.css` with a `Theme Name:` header or a `functions.php` → WordPress theme; otherwise vanilla (note whether there is a bundler: `vite`, `webpack`, `parcel`).
- **Package manager.** `pnpm-lock.yaml` → pnpm; `yarn.lock` → yarn; `bun.lockb` or `bun.lock` → bun; `package-lock.json` or nothing → npm.
- **Library.** Is `@andresclua/scrollbar` in `package.json`? Read `node_modules/@andresclua/scrollbar/package.json` for the installed version. The SCSS partial and themes need `node_modules/@andresclua/scrollbar/scss/_index.scss` and `dist/themes.css` to exist (added in 1.1.0; their class names changed in 2.0.0 and again in 3.0.0).
- **Installed version check (read it, do not assume).** Take the `version` field of the installed `package.json`. If it is `3.x`, these references apply as written. If it is `2.x` or `1.x`, **say the class names differ** (3.0.0 generates the `scrollbar` names above and has no class options; the 2.x and 1.x names are in `migration.md`), warn that `--is-active` changed meaning (2.x used it for scrolling, 3.0 for dragging), and **offer two choices**: upgrade first (`npm install @andresclua/scrollbar@latest`, or the project's package manager; run it only after the user confirms, never silently, and then follow `migration.md` for the project's own markup, CSS, SCSS and JS), or keep the installed version and write its names from [references/migration.md](references/migration.md). Do not mix two sets of names in one proposal.
- **Sass.** `sass` or `sass-embedded` in `devDependencies`, or `.scss` files in the source tree. Find the SCSS folder (for example `src/scss`, `assets/scss`, `styles`), how partials are named (`_name.scss`) and how they are loaded (`@use` / `@forward` or `@import`, from which entry file).
- **Naming convention.** Look at existing class names: BEM with prefixes (`c--card-a__title`, `g--...`), plain BEM, CSS modules, utility classes. The library's names are fixed; in a project with its own convention, propose the project's class next to `scrollbar` (Terra: `c--scrollbar-a scrollbar`). A Terra/Punky project has `stylelint-terra/flexible.mjs`: propose adding `'scrollbar'` to its list.
- **JS conventions.** A handlers folder or a central registry of modules, a `CLAUDE.md`, `.claude/skills`, lint and test scripts in `package.json`. Follow what exists.
- **Existing setup.** Search for `@andresclua/scrollbar`, `scrollbar__content`, `c--scrollbar-a` (a Terra sibling class, or a 2.x or 1.x setup), `__overlay` and `new Scrollbar(` to find an instance already in place, and note which names it uses.
- **Other scrollbar code.** Look for other scrollbar or smooth-scroll libraries in `package.json` and imports (`simplebar`, `simplebar-react`, `simplebar-vue`, `overlayscrollbars`, `perfect-scrollbar`, `smooth-scrollbar`, `lenis`, `@studio-freight/lenis`, `locomotive-scroll`), and for the project's own native-bar CSS (`::-webkit-scrollbar`, `scrollbar-width`, `scrollbar-color`).

**When something is already there**, say what you found before asking anything:

- This library already set up: change that setup (its options through the existing constructor call or `update()`, its SCSS) instead of adding a second one. Never create a second instance on the same element: the new one destroys the old one.
- Another scrollbar or smooth-scroll library on the same element or page: ask whether to replace it (then the proposal removes its import, init, markup wrapper and styles, and lists those files) or keep it and use this library elsewhere. Never run both on the same scroller, and never combine `mode: 'simulated'` with another wheel-easing library.
- The project's own `::-webkit-scrollbar` / `scrollbar-width` / `scrollbar-color` rules: show them, and propose removing or scoping them where this library takes over, since they can fight its look (especially in `mode: 'css'`).

**Installing.** If the library is not installed, say so and **offer** the install command for the detected package manager (`npm install @andresclua/scrollbar`, `pnpm add @andresclua/scrollbar`, `yarn add @andresclua/scrollbar` or `bun add @andresclua/scrollbar`). Say that it modifies `package.json` and the lockfile (or creates the lockfile) and fills `node_modules`. If the user says yes now, run it now (see Rules) so step 3 can read the installed files; otherwise list it in the proposal. If the installed version has no `scss/` folder, offer to upgrade or use the CSS route.

**No `package.json`** (typical for a WordPress theme or a plain HTML site): offer, as one question,

1. create one and install: `npm init -y` then `npm install @andresclua/scrollbar` (creates `package.json`, `package-lock.json` and `node_modules`; propose adding `node_modules` to `.gitignore`), then copy the files from `node_modules/@andresclua/scrollbar/dist/` into the project; or
2. keep the project free of Node: install the package in a folder outside the project (ask the user for the location, no default, before any write), or let the user supply the files, and copy only `Scrollbar.es.js`, `style.css` (and `themes.css` for themes) into the project.

Either way the project uses the no-bundler route (copied files imported by relative path); see [references/install.md](references/install.md) and the WordPress recipe in [references/integration.md](references/integration.md). Copied files record no version: note the version they came from (`node_modules/@andresclua/scrollbar/package.json`) in the proposal.

Tell the user in two to four lines what you found (framework, package manager, library version or "not installed", Sass yes/no and folder), then start the questions.

### 2. Ask, one question per turn

Ask one question per message, each with a recommended default and the reason in one line. Skip any question the request or the detection already answers. In the first question offer **"use the defaults for everything"**, which accepts every remaining default and goes straight to step 3. If the harness provides the `AskUserQuestion` tool, use it (the recommended option first); otherwise ask in plain text with numbered options.

1. **Where?** One container, several containers, or the whole page (`element: 'body'`). Default when the request names no element ("a scrollbar", "on my site"): the whole page (page mode needs no markup, one instance per page). Skip this question only when the request explicitly says the whole page. When it names an element (a sidebar, a list, a modal), confirm which one (selector or template file), because the markup changes.
2. **Mode?** `native` (default: custom thumb, scrolling stays native), `simulated` (adds eased wheel scrolling), `css` (only tints the native bar; no thumb, no `onScroll`).
3. **Axes?** `y` (default), `x`, or `both`. Skip for `mode: 'css'` and for page mode unless the page scrolls sideways.
4. **Style and auto-hide?** `primary` (default), `secondary` (half width) or `tertiary` (visible track); `autoHide` off by default (on if the user wants a minimal look). If a theme was already chosen, default to the theme's recommended style.
5. **Colors?** No theme (neutral gray, default), a built-in theme (`light`, `dark`, `neon`, `paper`, `glass`; suggest one from the site's background, see [references/themes.md](references/themes.md)), or the user's own colors (ask for thumb, hover and track). Ask whether they need to switch themes at runtime only if they mention it.
6. **Styling route?** Skip it when the project uses Sass and the user mentioned SCSS, or when the project has no Sass and the user did not ask for it (then use CSS with variables). Otherwise ask: SCSS partial (default when the project uses Sass: the rules land in their own SCSS with literal values), CSS with variables (default without Sass: `import '@andresclua/scrollbar/style.css'`, plus `themes.css` for themes), or copy the minimum (no dependency at all). Without a bundler (WordPress, plain HTML) the CSS route means copying `dist/Scrollbar.es.js` and `dist/style.css` (plus `dist/themes.css`) next to the page and importing by relative path; this is the default there. See [references/install.md](references/install.md), "Which path to choose".

Recap the answers in one line before moving on.

### 3. Verify against the installed version

Before writing a proposal, read the installed package, not only these references:

- `node_modules/@andresclua/scrollbar/dist/index.d.ts`: the `ScrollbarOptions` keys, their types and the methods.
- `node_modules/@andresclua/scrollbar/readme.md`: the options table and "Known behaviors".
- For the SCSS route, `node_modules/@andresclua/scrollbar/scss/`: the mixin names in `_blocks.scss` and `_theme-blocks.scss`, the theme names in `_theme-data.scss`.

If an option, mixin or theme you plan to use is missing there, or the installed files have something these references do not, **the installed files win**. Tell the user about the mismatch in one line (for example "the installed 2.0.0 uses the 2.x class names and class-name options; write its names from `migration.md`, or upgrade to 3.x first, whose class names differ") and adapt the proposal. If the package was installed in a folder outside the project (no `package.json` branch), read the same files there. If the package is not installed anywhere and the user declined the install, say the proposal follows the references for 3.0.0 and is unverified.

### 4. Propose, then wait for approval

Show one proposal, in this order, and nothing more:

1. **Files** that would be created or changed, with paths, and for each changed file the exact lines added. Include install commands (not yet run, or marked as done) with the files they change (`package.json`, the lockfile, `node_modules`), and any file removed or changed to replace another scrollbar library.
2. **Styles.** The minimal SCSS with only the blocks the answers need (see [references/scss-blocks.md](references/scss-blocks.md), "Assemble the minimum"), or the CSS imports, or the copied rules. For SCSS, also show how the file is loaded from the project's existing entry (an `@use` / `@import` line, a framework config entry, or an import in JS).
3. **Markup** for the container (skip for page mode), with a `height` or `max-height`, adapted to the project's templates (Vue SFC, JSX, Astro, PHP).
4. **JS**: the constructor call with only non-default options, in the framework's client-only hook, with `destroy()` on unmount, from [references/integration.md](references/integration.md). With the SCSS route or the "copy the minimum" rules, `width: null` and no color options. With `style.css` (bundled or copied next to the page) the defaults are fine.
5. **Notes**: anything from [references/pitfalls.md](references/pitfalls.md) that applies (padding under an overlay bar, `update({})` after loading content, inert on touch devices), and "pattern, not tested in this repo" for framework recipes.

Run the "Before proposing" checklist in [references/pitfalls.md](references/pitfalls.md) first.

Then stop and **wait for approval**. Do not write any file or run any command until the user approves (the only exception is an install the user already approved in step 1). If they ask for changes, update the proposal and show it again.

### 5. Write what was approved

- Run the approved install commands (library, and `sass` as a dev dependency if the SCSS route needs it and it is missing).
- Create and edit exactly the approved files, with the approved content. If an edit no longer applies cleanly (the file changed), stop and show the difference instead of improvising.
- Then offer, without running it yet, the project's existing `build`, `lint` or `test` script from `package.json`, and give the user the "How to check it works" list for their route from [references/install.md](references/install.md). In page mode the checks apply to `body`: it carries `data-scrollbar-init` and the variant and state modifiers (never the `scrollbar` class), and the wrappers are its direct children with the extra modifier `scrollbar__wrapper--page`.

### 6. Offer adjustments

After writing, offer the next small changes, one at a time:

- Another theme: change `$scrollbar-theme` (SCSS) or the `data-scrollbar-theme` value (runtime), and apply the theme's recommended style with `scrollbar.update({ style })`.
- Another style or auto-hide: `update({ style: 'tertiary' })`, `update({ autoHide: true })`, plus the matching block in the SCSS (`sb.tertiary`, `sb.autohide`).
- Other options at runtime: `update({ ... })` with any key from [references/options.md](references/options.md) except `element`.
- Content loaded later: `update({})` after it is in the DOM.

Each adjustment goes through the same propose → wait for approval → write loop when it changes files.

## Example: the shape of a proposal

Request: "a thin auto-hiding scrollbar on the sidebar, neon theme", in a Nuxt 3 project with Sass, a global stylesheet `assets/scss/main.scss` (listed in `nuxt.config.ts`) that loads partials with `@use`, and the library already installed (3.0.0).

Version check (step 1): read `node_modules/@andresclua/scrollbar/package.json`: it says `3.0.0`, so the 3.x names below apply as written. Had it said `2.x` or `1.x`, the answer would first say the class names differ (and that `--is-active` changed meaning) and offer to upgrade (after confirmation) or to use the installed version's names from `migration.md`.

Files:

- create `assets/scss/_scrollbar.scss`
- change `assets/scss/main.scss`: add `@use 'scrollbar';`
- change `components/AppSidebar.vue`: wrap the content in the container, create the instance on mount, destroy it on unmount

`assets/scss/_scrollbar.scss`:

```scss
@use '@andresclua/scrollbar/scss' as sb with ($scrollbar-theme: neon);

@include sb.base;
@include sb.secondary;
@include sb.autohide;
@include sb.reduced-motion;
```

`components/AppSidebar.vue` (`onMounted` never runs on the server, so this is the SSR guard; the import itself is safe on the server):

```vue
<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';
import Scrollbar from '@andresclua/scrollbar';

const root = ref(null);
let scrollbar = null;

onMounted(() => {
  scrollbar = new Scrollbar({ element: root.value, style: 'secondary', autoHide: true, width: null });
});

onBeforeUnmount(() => {
  scrollbar?.destroy();
  scrollbar = null;
});
</script>

<template>
  <aside ref="root" class="scrollbar" style="max-height: 100vh">
    <div class="scrollbar__content">
      <slot />
    </div>
  </aside>
</template>
```

Notes: neon recommends `tertiary`; you chose `secondary`, which halves neon's 6px to 3px. The bar overlays the content: add right padding to `__content` if text runs under it. The Nuxt recipe is a pattern, not tested in this repo. On touch devices the native bar stays (default `disableTouch: true`).

Shall I write these three changes? (I will wait for approval.)
