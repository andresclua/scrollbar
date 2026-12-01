---
name: scrollbar
description: Install, configure and style the @andresclua/scrollbar library (custom scrollbars for containers or the whole page) in the user's project, step by step and with their approval. Use it whenever the user wants a custom scrollbar with @andresclua/scrollbar, wants to install or configure it, set up its SCSS partial or its CSS with variables, pick a theme (light, dark, neon, paper, glass) or their own colors, choose options such as mode (native, css, simulated), axis, style (pill, thin, rail), autoHide or page mode, or wire it into Vue, Nuxt, React, Next.js, Astro, WordPress or vanilla JS. Also use it when an existing setup of this library looks wrong (no bar, wrong colors, thumb size off after loading content).
---

# Scrollbar

Set up `@andresclua/scrollbar` in the user's project with a human in the loop: detect what you can, ask one question per turn, propose the exact files, wait for approval, then write only what was approved.

The library draws a custom thumb over a container (`.c--scrollbar-a` with one `.c--scrollbar-a__content` child) or over the page (`element: 'body'`). The JS handles layout and hides the native bar; the styles (CSS with variables, or the SCSS partial) only paint the bar.

## References

Read a reference only when the step needs it.

| File | Read when |
| --- | --- |
| [references/install.md](references/install.md) | Choosing or explaining the styling route (CSS with variables, SCSS partial, copy the minimum), making Sass resolve the `@use`, the no-bundler setup, "how to check it works" and the common mistakes. |
| [references/options.md](references/options.md) | Choosing constructor options and their defaults, or explaining a method (`update`, `scrollTo`, `disable`, `enable`, `destroy`). |
| [references/scss-blocks.md](references/scss-blocks.md) | Writing the SCSS: which block mixins the chosen options need, configuration variables, `$fixed`, `$base-class`, the theme mixins and `sb.theme()`. |
| [references/themes.md](references/themes.md) | The user wants a built-in theme or runtime theme switching: values, recommended `style`, SCSS and CSS usage, page mode. |
| [references/integration.md](references/integration.md) | Writing the JS for the detected framework: client-only init, SSR guard, `destroy()` on unmount, `update({})` after new content. |
| [references/pitfalls.md](references/pitfalls.md) | Checking a proposal before showing it, or diagnosing a problem the user reports. |

## Rules

- **Never touch a file outside the approved list.** No drive-by edits, no reformatting, no new config files that were not shown.
- **Never run an install or any other command that changes the project without confirmation.** Reading files is fine.
- **Never invent options, defaults, mixins, themes or behaviors.** The sources are these references and the installed package (`dist/index.d.ts`, `readme.md`, `scss/`). If something is not there, it does not exist: say so.
- **With the user's own SCSS or copied CSS, never pass `thumbColor`, `trackColor` or `width`.** Pass `width: null` so the size comes from the stylesheet. Those options only write inline `--scrollbar-*` variables, which literal SCSS values never read. They are only for the `style.css` route.
- **Keep `$base-class` and `baseClass` equal.** If either changes, `activeClass` and `draggingClass` change too.
- **Converse in the user's language.** Code, comments and file contents follow the project's language and conventions (English when there is no signal).
- **Mark framework recipes as untested patterns** when you propose them (see [references/integration.md](references/integration.md)).
- **No CDN links.** The library is installed from npm or copied from `node_modules`.

## Workflow

### 1. Detect (do not ask)

Read the project and note the answers. Ask nothing in this step.

- **Framework.** From `package.json` dependencies and config files: `nuxt` / `nuxt.config.*` → Nuxt; `next` / `next.config.*` → Next.js (App Router if there is an `app/` folder); `astro` / `astro.config.*` → Astro; `vue` → Vue 3; `react` → React; a `style.css` with a `Theme Name:` header or a `functions.php` → WordPress theme; otherwise vanilla (note whether there is a bundler: `vite`, `webpack`, `parcel`).
- **Package manager.** `pnpm-lock.yaml` → pnpm; `yarn.lock` → yarn; `bun.lockb` or `bun.lock` → bun; `package-lock.json` or nothing → npm.
- **Library.** Is `@andresclua/scrollbar` in `package.json`? Read `node_modules/@andresclua/scrollbar/package.json` for the installed version. The SCSS partial and themes need `node_modules/@andresclua/scrollbar/scss/_index.scss` and `dist/themes.css` to exist (added in 1.1.0).
- **Sass.** `sass` or `sass-embedded` in `devDependencies`, or `.scss` files in the source tree. Find the SCSS folder (for example `src/scss`, `assets/scss`, `styles`), how partials are named (`_name.scss`) and how they are loaded (`@use` / `@forward` or `@import`, from which entry file).
- **Naming convention.** Look at existing class names: BEM with prefixes (`c--card-a__title`, `g--...`), plain BEM, CSS modules, utility classes. The default `c--scrollbar-a` fits BEM projects; only propose another `baseClass` if the project's convention requires it.
- **JS conventions.** A handlers folder or a central registry of modules, a `CLAUDE.md`, `.claude/skills`, lint and test scripts in `package.json`. Follow what exists.
- **Existing setup.** Search for `@andresclua/scrollbar`, `c--scrollbar-a` and `new Scrollbar(` to find an instance already in place.

If the library is not installed, say so and **offer** the install command for the detected package manager (`npm install @andresclua/scrollbar`, `pnpm add @andresclua/scrollbar`, `yarn add @andresclua/scrollbar` or `bun add @andresclua/scrollbar`). Run it only after the user confirms; if they confirm now, run it now so step 3 can read the installed files. If they prefer to wait, list it in the proposal (step 4). If the installed version has no `scss/` folder, offer to upgrade or use the CSS route.

Tell the user in two to four lines what you found (framework, package manager, library version or "not installed", Sass yes/no and folder), then start the questions.

### 2. Ask, one question per turn

Ask one question per message, each with a recommended default and the reason in one line. Skip any question the request or the detection already answers. In the first question offer **"use the defaults for everything"**, which accepts every remaining default and goes straight to step 3. If the harness provides the `AskUserQuestion` tool, use it (the recommended option first); otherwise ask in plain text with numbered options.

1. **Where?** One container, several containers, or the whole page (`element: 'body'`). Default: what the request says. A request about a panel, sidebar, list or modal means a container; a request about "my site", "my project" or "the page" with no element named means the whole page. Page mode needs no markup and has one instance per page.
2. **Mode?** `native` (default: custom thumb, scrolling stays native), `simulated` (adds eased wheel scrolling), `css` (only tints the native bar; no thumb, no `onScroll`).
3. **Axes?** `y` (default), `x`, or `both`. Skip for `mode: 'css'` and for page mode unless the page scrolls sideways.
4. **Style and auto-hide?** `pill` (default), `thin` or `rail`; `autoHide` off by default (on if the user wants a minimal look). If a theme was already chosen, default to the theme's recommended style.
5. **Colors?** No theme (neutral gray, default), a built-in theme (`light`, `dark`, `neon`, `paper`, `glass`; suggest one from the site's background, see [references/themes.md](references/themes.md)), or the user's own colors (ask for thumb, hover and track). Ask whether they need to switch themes at runtime only if they mention it.
6. **Styling route?** Skip it when the project uses Sass and the user mentioned SCSS, or when the project has no Sass and the user did not ask for it (then use CSS with variables). Otherwise ask: SCSS partial (default when the project uses Sass: the rules land in their own SCSS with literal values), CSS with variables (default without Sass: `import '@andresclua/scrollbar/style.css'`, plus `themes.css` for themes), or copy the minimum (no dependency at all). See [references/install.md](references/install.md), "Which path to choose".

Recap the answers in one line before moving on.

### 3. Verify against the installed version

Before writing a proposal, read the installed package, not only these references:

- `node_modules/@andresclua/scrollbar/dist/index.d.ts`: the `ScrollbarOptions` keys, their types and the methods.
- `node_modules/@andresclua/scrollbar/readme.md`: the options table and "Known behaviors".
- For the SCSS route, `node_modules/@andresclua/scrollbar/scss/`: the mixin names in `_blocks.scss` and `_theme-blocks.scss`, the theme names in `_theme-data.scss`.

If an option, mixin or theme you plan to use is missing there, or the installed files have something these references do not, **the installed files win**. Tell the user about the mismatch in one line (for example "the installed 1.0.0 has no SCSS partial; the CSS route works, or upgrade to 1.1.0") and adapt the proposal. If the package is not installed yet and the user declined the install, say the proposal follows the references for 1.1.0 and is unverified.

### 4. Propose, then wait for approval

Show one proposal, in this order, and nothing more:

1. **Files** that would be created or changed, with paths, and for each changed file the exact lines added. Include install commands (not yet run) if any.
2. **Styles.** The minimal SCSS with only the blocks the answers need (see [references/scss-blocks.md](references/scss-blocks.md), "Assemble the minimum"), or the CSS imports, or the copied rules. For SCSS, also show how the file is loaded from the project's existing entry (an `@use` / `@import` line, a framework config entry, or an import in JS).
3. **Markup** for the container (skip for page mode), with a `height` or `max-height`, adapted to the project's templates (Vue SFC, JSX, Astro, PHP).
4. **JS**: the constructor call with only non-default options, in the framework's client-only hook, with `destroy()` on unmount, from [references/integration.md](references/integration.md). With the SCSS or copied route, `width: null` and no color options.
5. **Notes**: anything from [references/pitfalls.md](references/pitfalls.md) that applies (padding under an overlay bar, `update({})` after loading content, inert on touch devices), and "pattern, not tested in this repo" for framework recipes.

Run the "Before proposing" checklist in [references/pitfalls.md](references/pitfalls.md) first.

Then stop and **wait for approval**. Do not write any file or run any command until the user approves. If they ask for changes, update the proposal and show it again.

### 5. Write what was approved

- Run the approved install commands (library, and `sass` as a dev dependency if the SCSS route needs it and it is missing).
- Create and edit exactly the approved files, with the approved content. If an edit no longer applies cleanly (the file changed), stop and show the difference instead of improvising.
- Then offer, without running it yet, the project's existing `build`, `lint` or `test` script from `package.json`, and give the user the "How to check it works" list for their route from [references/install.md](references/install.md). In page mode the checks apply to `body`: it carries `data-scrollbar-style`, and the tracks are its direct children with the extra class `c--scrollbar-a__track--page`.

### 6. Offer adjustments

After writing, offer the next small changes, one at a time:

- Another theme: change `$theme` (SCSS) or the `data-scrollbar-theme` value (runtime), and apply the theme's recommended style with `scrollbar.update({ style })`.
- Another style or auto-hide: `update({ style: 'rail' })`, `update({ autoHide: true })`, plus the matching block in the SCSS (`sb.rail`, `sb.autohide`).
- Other options at runtime: `update({ ... })` with any key from [references/options.md](references/options.md) except `element` and `baseClass`.
- Content loaded later: `update({})` after it is in the DOM.

Each adjustment goes through the same propose → wait for approval → write loop when it changes files.

## Example: the shape of a proposal

Request: "a thin auto-hiding scrollbar on the sidebar, neon theme", in a Vite project with Sass in `src/scss/`, files loaded through `@use` in `src/scss/main.scss`.

> Files:
> - create `src/scss/_scrollbar.scss`
> - change `src/scss/main.scss`: add `@use 'scrollbar';`
> - change `src/js/main.js`: create the instance
>
> `src/scss/_scrollbar.scss`:
> ```scss
> @use '@andresclua/scrollbar/scss' as sb with ($theme: neon);
>
> @include sb.base;
> @include sb.thin;
> @include sb.autohide;
> @include sb.reduced-motion;
> ```
>
> Markup: `<aside class="c--scrollbar-a" style="max-height: 100vh"><div class="c--scrollbar-a__content">…</div></aside>`
>
> JS: `new Scrollbar({ element: '.c--scrollbar-a', style: 'thin', autoHide: true, width: null });`
>
> Notes: neon recommends `rail`; you chose `thin`, which halves neon's 6px to 3px. The bar overlays the content: add right padding to `__content` if text runs under it.
>
> Shall I write these three changes?
