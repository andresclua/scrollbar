// @vitest-environment node
// Guard: the docs, the skill and the site must not use the 2.0 names (3.0.0 gave the library its own `scrollbar*`
// names) nor the 1.x ones (2.0.0 renamed those).
// 2.0 forms: the c--scrollbar-a elements and modifiers (c--scrollbar-a__*, c--scrollbar-a--*), the track and host
// attributes (data-scrollbar-axis, data-scrollbar-page on a track, data-scrollbar-style), the removed options
// (baseClass, activeClass, draggingClass), the renamed mixins (sb.thin, sb.rail), the SCSS $base-class and the 2.0
// configuration variable names, and the 2.0 style values (style: 'pill' | 'thin' | 'rail', or any quoted pill/thin/rail).
// 1.x forms: __track*, __thumb and is-dragging.
// Not stale: the bare `c--scrollbar-a` (the Terra sibling class the docs recommend), the site's own c--* classes, and
// the `<style data-scrollbar-page>` stylesheet marker the library still injects in page mode.
// ALLOWLIST (explicit, the only places that may name the old names because they ARE the migration docs):
//   1. skill/references/migration.md          (whole file)
//   2. readme.md, section "## Migrating to 3.0" (until the next "## " heading)
//   3. CHANGELOG.md, the "### Migration" subsection of "## [3.0.0]" (older versions are history, not scanned)
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { resolve, join, relative } from 'node:path';

const ROOT = resolve(__dirname, '..');
const STALE = new RegExp(
    [
        // 2.0
        'c--scrollbar-a__',
        'c--scrollbar-a--',
        'data-scrollbar-axis',
        '(?<!<style |style\\[)data-scrollbar-page',
        'data-scrollbar-style',
        '\\bbaseClass\\b',
        '\\bactiveClass\\b',
        '\\bdraggingClass\\b',
        '\\bsb\\.(?:thin|rail)\\b',
        '\\$base-class\\b',
        '\\$(?:width|theme|radius|thumb|thumb-hover|track|track-rail)\\b(?!-)',
        "['\"](?:pill|thin|rail)['\"]",
        // 1.x
        '__track',
        '__thumb',
        'is-dragging',
    ].join('|'),
);

const walk = (dir) =>
    existsSync(dir)
        ? readdirSync(dir).flatMap((n) => {
              const p = join(dir, n);
              return statSync(p).isDirectory() ? walk(p) : [p];
          })
        : [];
const rel = (p) => relative(ROOT, p).split('\\').join('/');

// Removes /* */ and // comments (a // after a colon is a URL, not a comment).
const stripComments = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
// A bare reference to the library wrapper (no axis or page modifier) used as a selector: followed, before any ; or },
// by a {. The library's own wrapper rules key on the modifier classes: a bare `.scrollbar__wrapper` override ties at
// (0,1,0) with the base --y/--x rules (load order decides width or background) and loses to the variant, theme,
// corner-inset and injected positioning rules, so it silently loses some of its declarations.
const BARE_RULE = /\.scrollbar__wrapper(?![\w-])[^{};]*\{/g;
// `&__wrapper` (no modifier) nested anywhere inside a block whose selector chain contains the .scrollbar block, with
// declarations of its own (a `&__wrapper { &--y { } }` wrapper rule that only nests modifiers is fine).
function nestedBare(scss) {
    const out = [];
    const stack = [];
    let buf = '';
    for (const ch of scss) {
        if (ch === '{') {
            const sel = buf.trim();
            stack.push({ sel, decls: false });
            buf = '';
        } else if (ch === '}') {
            const top = stack.pop();
            if (buf.trim()) top.decls = true;
            const inScrollbar = stack.some((x) => /(^|[\s,>+~])\.scrollbar(?![\w-])/.test(x.sel));
            if (inScrollbar && top.decls && /&__wrapper(?![\w-])/.test(top.sel)) out.push(top.sel);
            buf = '';
        } else if (ch === ';') {
            if (stack.length) stack[stack.length - 1].decls = true;
            buf = '';
        } else buf += ch;
    }
    return out;
}

// Removes a markdown section: from the heading line up to (not including) the next heading of the same or higher level.
function stripSection(text, heading) {
    const lines = text.split('\n');
    const level = heading.match(/^#+/)[0].length;
    const out = [];
    let skipping = false;
    for (const l of lines) {
        const h = l.match(/^(#+)\s/);
        if (skipping && h && h[1].length <= level) skipping = false;
        if (!skipping && l.trim() === heading) skipping = true;
        if (!skipping) out.push(l);
    }
    return out.join('\n');
}

// [file, text-to-scan] pairs, with the allowlist applied.
function targets() {
    const out = [];
    const files = [
        ...walk(resolve(ROOT, 'skill')),
        ...walk(resolve(ROOT, 'src/js/site')),
        ...walk(resolve(ROOT, 'src/scss/site')),
        ...readdirSync(resolve(ROOT, 'src')).filter((f) => f.endsWith('.html')).map((f) => resolve(ROOT, 'src', f)),
        ...walk(resolve(ROOT, 'src/partials')),
    ].filter((p) => rel(p) !== 'skill/references/migration.md'); // allowlist 1
    for (const f of files) out.push([rel(f), readFileSync(f, 'utf8')]);
    // allowlist 2
    out.push(['readme.md', stripSection(readFileSync(resolve(ROOT, 'readme.md'), 'utf8'), '## Migrating to 3.0')]);
    // allowlist 3: only the 3.0.0 entry is scanned, minus its migration subsection
    const cl = readFileSync(resolve(ROOT, 'CHANGELOG.md'), 'utf8');
    const entry = cl.match(/^## \[3\.0\.0\][\s\S]*?(?=^## \[)/m);
    out.push(['CHANGELOG.md (3.0.0 entry)', entry ? stripSection(entry[0], '### Migration') : '']);
    return out;
}

describe('stale 2.0 and 1.x names', () => {
    it('the pattern catches every old form', () => {
        for (const s of [
            'c--scrollbar-a__overlay', 'c--scrollbar-a__overlay__item', 'c--scrollbar-a__content', 'c--scrollbar-a--second',
            'c--scrollbar-a--is-active', "[data-scrollbar-axis='y']", '[data-scrollbar-page]', "setAttribute('data-scrollbar-page', '')",
            'data-scrollbar-style="pill"', 'baseClass', 'activeClass', 'draggingClass', '@include sb.thin;', 'sb.rail(true)',
            "$base-class: 'x'", '$width: 8px', 'with ($theme: neon)', '$thumb-hover: #fff', '$track-rail: red',
            "style: 'pill'", "style: 'thin'", 'update({ style: "rail" })', "['pill', 'thin', 'rail']",
            'c--scrollbar-a__track--y', '__track', '__thumb', 'x--is-dragging', 'a__track--page',
        ]) expect(STALE.test(s), s).toBe(true);
        for (const s of [
            'scrollbar__wrapper--y', 'scrollbar__wrapper--page', 'scrollbar__item', 'scrollbar--is-active', 'scrollbar--secondary',
            '<div class="c--scrollbar-a scrollbar">', '_c--scrollbar-a.scss', 'c--page-a__title', 'c--hero-a--second',
            '<style data-scrollbar-page>', "style[data-scrollbar-page]", 'data-scrollbar-init', 'data-scrollbar-theme',
            '$scrollbar-width: 8px', 'with ($scrollbar-theme: neon)', '$scrollbar-track-rail', "style: 'tertiary'",
            'sb.secondary', 'scrollbar-width: thin', 'the `rail` track',
        ]) expect(STALE.test(s), s).toBe(false);
    });
    it('the section stripper removes only the named section', () => {
        const t = '## A\nx\n## Migrating to 3.0\n__thumb\n### sub\n__track\n## B\ny';
        expect(stripSection(t, '## Migrating to 3.0')).toBe('## A\nx\n## B\ny');
    });
    it('the readme and the changelog have their migration sections (so the allowlist is real)', () => {
        expect(readFileSync(resolve(ROOT, 'readme.md'), 'utf8')).toMatch(/^## Migrating to 3\.0$/m);
        const cl = readFileSync(resolve(ROOT, 'CHANGELOG.md'), 'utf8');
        expect(cl).toMatch(/^## \[3\.0\.0\] - 2026-12-03$/m);
        expect(cl.match(/^## \[3\.0\.0\][\s\S]*?(?=^## \[)/m)?.[0]).toMatch(/^### Migration$/m);
        expect(existsSync(resolve(ROOT, 'skill/references/migration.md'))).toBe(true);
    });
    it('scans a meaningful set of files', () => {
        expect(targets().length).toBeGreaterThan(40);
    });
    it('no stale name outside the allowlist', () => {
        const hits = [];
        for (const [file, text] of targets()) {
            text.split('\n').forEach((line, i) => {
                if (STALE.test(line)) hits.push(`${file}:${i + 1}: ${line.trim().slice(0, 110)}`);
            });
        }
        expect(hits).toEqual([]);
    });
    // Specificity: the library's wrapper rules key on the modifier classes (.scrollbar__wrapper--y, (0,1,0) and up); a
    // site override written with the bare wrapper class only ties with the base rules and loses to the variant, theme,
    // corner-inset and injected positioning rules, unlike the same override with the modifier. Comments
    // are stripped before matching, so a comment cannot hide a rule and a rule cannot hide behind a comment.
    it('every site override of the wrapper uses the axis or page modifier (comments stripped, nested forms included)', () => {
        const bare = [];
        for (const [file, text] of targets()) {
            if (!/^src\/(scss|js)\/site\//.test(file)) continue;
            const code = stripComments(text);
            for (const m of code.matchAll(BARE_RULE)) bare.push(`${file}: ${code.slice(0, m.index).split('\n').length}: ${m[0].replace(/\s+/g, ' ').slice(0, 90)}`);
            if (file.endsWith('.scss')) bare.push(...nestedBare(code).map((l) => `${file}: nested bare &__wrapper: ${l}`));
        }
        expect(bare).toEqual([]);
    });
    it('the bare-wrapper helpers catch the bare forms and ignore what is fine', () => {
        const hit = (t) => [...stripComments(t).matchAll(BARE_RULE)].length;
        expect(hit('.a > .scrollbar__wrapper { top: 0 }')).toBe(1);
        expect(hit('.a > .scrollbar__wrapper,\n.b > .x { top: 0 }')).toBe(1);
        expect(hit("el.classList.add('x'); .scrollbar__wrapper { top: 0 }")).toBe(1);
        expect(hit('/* .scrollbar__wrapper { top: 0 } */')).toBe(0);
        expect(hit('// .scrollbar__wrapper { top: 0 }')).toBe(0);
        expect(hit('/* note */ .scrollbar__wrapper { top: 0 }')).toBe(1);
        expect(hit('.a > .scrollbar__wrapper--y { top: 0 }')).toBe(0);
        expect(hit('.a .scrollbar__item { top: 0 }')).toBe(0);
        expect(hit("host.querySelector('.scrollbar__wrapper'); x();")).toBe(0);
        expect(nestedBare('.scrollbar { &__wrapper { top: 0; } }')).toHaveLength(1);
        expect(nestedBare('.scrollbar { &__wrapper { &--y { top: 0; } } }')).toHaveLength(0);
        expect(nestedBare('.scrollbar { &__wrapper--y { top: 0; } }')).toHaveLength(0);
        expect(nestedBare('.scrollbar { &__item { top: 0; } }')).toHaveLength(0);
        expect(nestedBare('.c--canvas-x { &__wrapper { top: 0; } }')).toHaveLength(0);
        expect(nestedBare('.scrollbar { .x { &__wrapper { top: 0; } } }')).toHaveLength(1);
        expect(nestedBare(stripComments('/* .scrollbar { &__wrapper { top: 0; } } */'))).toHaveLength(0);
    });
});
