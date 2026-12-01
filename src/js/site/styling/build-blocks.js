// Node only (no browser APIs). Builds the Styling panel's catalogue from the real partial in scss/, so nothing the
// panel shows is written by hand: block sources are cut from scss/_blocks.scss between its @block / @end markers,
// compiled output comes from Sass, theme values come from scss/_theme-data.scss.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as sass from 'sass';

// The var(--scrollbar-*) values src/scss/style.scss passes to the partial (the CSS flavor).
const CSS_VARS_WITH = `(
    $thumb: var(--scrollbar-thumb),
    $thumb-hover: var(--scrollbar-thumb-hover),
    $radius: var(--scrollbar-radius),
    $width: var(--scrollbar-width),
    $track: var(--scrollbar-track, transparent),
    $track-rail: var(--scrollbar-track, var(--scrollbar-track-rail, rgba(128, 128, 128, 0.18)))
)`;

// The configuration variables of scss/_config.scss that the standalone nested text declares.
export const VARIABLES = ['base-class', 'width', 'radius', 'thumb', 'thumb-hover', 'track', 'track-rail'];

const countLines = (text) => text.split('\n').filter((l) => l.trim()).length;

// Cuts "// @block id "label" [required]" ... "// @end" sections and returns the nested body of each mixin.
function parseBlocks(file) {
    const out = [];
    const re = /\/\/ @block (\S+) "([^"]*)"( required)?\n([\s\S]*?)\n\/\/ @end/g;
    for (const m of file.matchAll(re)) {
        const lines = m[4].split('\n');
        const last = lines.lastIndexOf('}');
        // lines[0] is "@mixin name(...) {"; the body is what sits between it and the closing brace.
        const source = lines
            .slice(1, last)
            .map((l) => (l.startsWith('    ') ? l.slice(4) : l))
            .join('\n')
            .replace(/config\.\$/g, '$')
            .trimEnd();
        out.push({ id: m[1], label: m[2], required: Boolean(m[3]), source });
    }
    return out;
}

const compile = (text, root) => sass.compileString(text, { loadPaths: [join(root, 'scss')], style: 'expanded' }).css.trim();

// One compile prints every theme's keys as custom properties: values come back exactly as Sass writes them.
function themeData(root) {
    const css = compile(
        `@use 'theme-data' as d;
         @each $n, $t in d.$themes { .#{$n} { @each $k, $v in $t { --#{$k}: #{$v}; } } }`,
        root
    );
    const themes = [];
    for (const m of css.matchAll(/\.([\w-]+) \{([^}]*)\}/g)) {
        const values = {};
        for (const d of m[2].matchAll(/--([\w-]+): ([^;]+);/g)) values[d[1]] = d[2].trim();
        themes.push({ name: m[1], style: values.style, values });
    }
    return themes;
}

function defaultValues(root) {
    const css = compile(`@use 'config' as c; x { ${VARIABLES.map((k) => `--${k}: #{c.$${k}};`).join(' ')} }`, root);
    const values = {};
    for (const d of css.matchAll(/--([\w-]+): ([^;]+);/g)) values[d[1]] = d[2].trim();
    return values;
}

export function buildBlocks(root = process.cwd()) {
    const parsed = parseBlocks(readFileSync(join(root, 'scss/_blocks.scss'), 'utf8'));
    const blocks = parsed.map((b) => {
        const call = `@include sb.${b.id};`;
        const cssLiteral = compile(`@use 'index' as sb; ${call}`, root);
        const cssVars = compile(`@use 'index' as sb with ${CSS_VARS_WITH}; ${call}`, root);
        return { ...b, call, cssLiteral, cssVars, lines: { source: countLines(b.source), css: countLines(cssVars) } };
    });

    const themes = themeData(root);
    const chunks = compile(`@use 'index' as sb; @include sb.themes-vars;`, root).split(/\n\n/);
    if (chunks.length !== themes.length) throw new Error('themes-vars output does not match the theme list');
    themes.forEach((t, i) => (t.vars = chunks[i]));

    return { blocks, themes, defaults: defaultValues(root) };
}
