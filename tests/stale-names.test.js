// @vitest-environment node
// Guard: the docs, the skill and the site must not use the 1.x class names (2.0.0 renamed them to Terra reserved words).
// Stale forms: __track*, __thumb, is-dragging and the __<element>--y|x|page modifier classes.
// ALLOWLIST (explicit, the only places that may name the old classes because they ARE the migration docs):
//   1. skill/references/migration.md           (whole file)
//   2. readme.md, section "## Migrating from 1.x" (until the next "## " heading)
//   3. CHANGELOG.md, the "### Migration" subsection of "## [2.0.0]" (older versions are history, not scanned)
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { resolve, join, relative } from 'node:path';

const ROOT = resolve(__dirname, '..');
const STALE = /__track|__thumb|is-dragging|__[\w-]+--(?:y|x|page)\b/;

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
// A bare (non-attribute) reference to the library overlay used as a selector: followed, before any ; or }, by a {.
const BARE_RULE = /c--scrollbar-a__overlay(?![\w-]|\[)[^{};]*\{/g;
// `&__overlay` (no attribute, not __item) nested anywhere inside a block whose selector chain contains the .c--scrollbar-a block.
function nestedBare(scss) {
    const out = [];
    const stack = [];
    let buf = '';
    for (const ch of scss) {
        if (ch === '{') {
            const sel = buf.trim();
            stack.push(sel);
            const inScrollbar = stack.slice(0, -1).some((x) => /(^|[\s,>+~])\.c--scrollbar-a(?![\w-])/.test(x));
            if (inScrollbar && /&__overlay(?![\w-]|\[)/.test(sel)) out.push(sel);
            buf = '';
        } else if (ch === '}') {
            stack.pop();
            buf = '';
        } else if (ch === ';') buf = '';
        else buf += ch;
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
    ].filter((p) => rel(p) !== 'skill/references/migration.md'); // allowlist 1
    for (const f of files) out.push([rel(f), readFileSync(f, 'utf8')]);
    // allowlist 2
    out.push(['readme.md', stripSection(readFileSync(resolve(ROOT, 'readme.md'), 'utf8'), '## Migrating from 1.x')]);
    // allowlist 3: only the 2.0.0 entry is scanned, minus its migration subsection
    const cl = readFileSync(resolve(ROOT, 'CHANGELOG.md'), 'utf8');
    const entry = cl.match(/^## \[2\.0\.0\][\s\S]*?(?=^## \[)/m);
    out.push(['CHANGELOG.md (2.0.0 entry)', entry ? stripSection(entry[0], '### Migration') : '']);
    return out;
}

describe('stale 1.x class names', () => {
    it('the pattern catches every old form', () => {
        for (const s of ['c--scrollbar-a__track--y', '__track', '__thumb', 'x--is-dragging', 'c--scrollbar-a__overlay--x', 'a__track--page']) expect(STALE.test(s), s).toBe(true);
        for (const s of ['c--scrollbar-a__overlay', 'c--scrollbar-a__overlay__item', 'c--scrollbar-a--second', 'data-scrollbar-axis', 'c--page-a__title']) expect(STALE.test(s), s).toBe(false);
    });
    it('the section stripper removes only the named section', () => {
        const t = '## A\nx\n## Migrating from 1.x\n__thumb\n### sub\n__track\n## B\ny';
        expect(stripSection(t, '## Migrating from 1.x')).toBe('## A\nx\n## B\ny');
    });
    it('the readme and the changelog have their migration sections (so the allowlist is real)', () => {
        expect(readFileSync(resolve(ROOT, 'readme.md'), 'utf8')).toMatch(/^## Migrating from 1\.x$/m);
        expect(readFileSync(resolve(ROOT, 'CHANGELOG.md'), 'utf8')).toMatch(/^## \[2\.0\.0\] - 2026-12-02$/m);
        expect(readFileSync(resolve(ROOT, 'CHANGELOG.md'), 'utf8')).toMatch(/^### Migration$/m);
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
    // Specificity: the library's overlay rules are (0,2,0)/(0,3,0) because they key on [data-scrollbar-axis]; a site
    // override written with the bare overlay class can silently lose. Comments are stripped before matching, so a
    // comment cannot hide a rule and a rule cannot hide behind a comment.
    it('every site override of the overlay uses the attribute form (comments stripped, nested forms included)', () => {
        const bare = [];
        for (const [file, text] of targets()) {
            if (!/^src\/(scss|js)\/site\//.test(file)) continue;
            const code = stripComments(text);
            for (const m of code.matchAll(BARE_RULE)) bare.push(`${file}: ${code.slice(0, m.index).split('\n').length}: ${m[0].replace(/\s+/g, ' ').slice(0, 90)}`);
            if (file.endsWith('.scss')) bare.push(...nestedBare(code).map((l) => `${file}: nested bare &__overlay: ${l}`));
        }
        expect(bare).toEqual([]);
    });
    it('the bare-overlay helpers catch what the old line filter let through, and ignore what is fine', () => {
        const hit = (t) => [...stripComments(t).matchAll(BARE_RULE)].length;
        expect(hit(".a > .c--scrollbar-a__overlay { top: 0 }")).toBe(1);
        expect(hit(".a > .c--scrollbar-a__overlay,\n.b > .x { top: 0 }")).toBe(1);
        expect(hit("el.classList.add('x'); .c--scrollbar-a__overlay { top: 0 }")).toBe(1); // a classList on the line no longer hides it
        expect(hit("/* .c--scrollbar-a__overlay { top: 0 } */")).toBe(0);
        expect(hit("// .c--scrollbar-a__overlay { top: 0 }")).toBe(0);
        expect(hit("/* note */ .c--scrollbar-a__overlay { top: 0 }")).toBe(1); // a '*' comment on the line no longer hides it
        expect(hit(".a > .c--scrollbar-a__overlay[data-scrollbar-axis='y'] { top: 0 }")).toBe(0);
        expect(hit(".a .c--scrollbar-a__overlay__item { top: 0 }")).toBe(0);
        expect(hit("host.querySelector('.c--scrollbar-a__overlay'); x();")).toBe(0);
        expect(nestedBare(".c--scrollbar-a { &__overlay { top: 0; } }")).toHaveLength(1);
        expect(nestedBare(".c--scrollbar-a { &__overlay[data-scrollbar-axis='y'] { top: 0; } }")).toHaveLength(0);
        expect(nestedBare(".c--scrollbar-a { &__overlay__item { top: 0; } }")).toHaveLength(0);
        expect(nestedBare(".c--canvas-x { &__overlay { top: 0; } }")).toHaveLength(0);
        expect(nestedBare(".c--scrollbar-a { .x { &__overlay { top: 0; } } }")).toHaveLength(1);
        expect(nestedBare(stripComments("/* .c--scrollbar-a { &__overlay { } } */"))).toHaveLength(0);
    });
});
