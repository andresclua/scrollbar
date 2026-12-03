// Node only (no browser APIs). Builds the Styling panel's catalogue from the real partial in scss/, so nothing the
// panel shows is written by hand: block sources are cut from scss/_blocks.scss between its @block / @end markers,
// compiled output comes from Sass, theme values come from scss/_theme-data.scss.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as sass from 'sass';

// The var(--scrollbar-*) values src/scss/style.scss passes to the partial (the CSS flavor).
const CSS_VARS_WITH = `(
    $scrollbar-thumb: var(--scrollbar-thumb),
    $scrollbar-thumb-hover: var(--scrollbar-thumb-hover),
    $scrollbar-radius: var(--scrollbar-radius),
    $scrollbar-width: var(--scrollbar-width),
    $scrollbar-track: var(--scrollbar-track, transparent),
    $scrollbar-track-rail: var(--scrollbar-track, var(--scrollbar-track-rail, rgba(128, 128, 128, 0.18)))
)`;

// The configuration variables of scss/_config.scss that the standalone nested text declares ($scrollbar-<key>).
export const VARIABLES = ['width', 'radius', 'thumb', 'thumb-hover', 'track', 'track-rail'];

const countLines = (text) => text.split('\n').filter((l) => l.trim()).length;

// Cuts "// @block id "label" [required]" ... "// @end" sections and returns the nested body of each mixin.
// Strict: any marker that does not parse, a missing @end, a missing closing brace, a mixin whose name differs from its
// id, or a number of required blocks other than one throws, so a broken marker can never drop a block silently.
export function parseBlocks(file) {
    const starts = (file.match(/^\/\/ @block\b/gm) || []).length;
    const ends = (file.match(/^\/\/ @end\b/gm) || []).length;
    const re = /^\/\/ @block (\S+) "([^"]*)"( required)?\n([\s\S]*?)\n\/\/ @end$/gm;
    const out = [];
    for (const m of file.matchAll(re)) {
        if (/^\/\/ @block\b/m.test(m[4])) throw new Error(`Block "${m[1]}" has no @end before the next @block marker.`);
        const lines = m[4].split('\n');
        const header = lines[0].match(/^@mixin ([\w-]+)/);
        if (!header) throw new Error(`Block "${m[1]}": the line after the marker must be "@mixin ${m[1]}".`);
        if (header[1] !== m[1]) throw new Error(`Block "${m[1]}": mixin name "${header[1]}" differs from the block id.`);
        const last = lines.lastIndexOf('}');
        if (last < 1) throw new Error(`Block "${m[1]}": missing closing brace "}" at column 0 before @end.`);
        // lines[0] is "@mixin name(...) {"; the body is what sits between it and the closing brace.
        const source = lines
            .slice(1, last)
            .map((l) => (l.startsWith('    ') ? l.slice(4) : l))
            .join('\n')
            .replace(/config\.\$/g, '$')
            .trimEnd();
        out.push({ id: m[1], label: m[2], required: Boolean(m[3]), source });
    }
    if (starts !== out.length || ends !== out.length) {
        throw new Error(`Malformed block markers: ${starts} "// @block", ${ends} "// @end", ${out.length} parsed. Expected: // @block <id> "<label>" [required] ... // @end`);
    }
    const required = out.filter((b) => b.required).length;
    if (required !== 1) throw new Error(`Exactly one block must be marked required, found ${required}.`);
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
    const css = compile(`@use 'config' as c; x { ${VARIABLES.map((k) => `--${k}: #{c.$scrollbar-${k}};`).join(' ')} }`, root);
    const values = {};
    for (const d of css.matchAll(/--([\w-]+): ([^;]+);/g)) values[d[1]] = d[2].trim();
    return values;
}

// The :root rule of the compiled src/scss/style.scss: the neutral defaults and the variable contract.
function rootDefaults(root) {
    const css = sass.compile(join(root, 'src/scss/style.scss'), { style: 'expanded' }).css;
    const m = css.match(/(^|\n):root \{[^}]*\}/);
    if (!m) throw new Error('src/scss/style.scss has no :root rule');
    return m[0].trim();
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

    return { blocks, themes, defaults: defaultValues(root), rootVars: rootDefaults(root) };
}
