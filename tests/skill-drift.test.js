// @vitest-environment node
// (esbuild, used for the JS syntax checks, refuses to load under jsdom.)
// Drift guard for the Claude Code skill in skill/: its references must name every option, block, theme and file the
// library really ships, and every SCSS and JS example in them must compile or parse.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import * as sass from 'sass';
import { transformWithEsbuild } from 'vite';
import { readFileSync, readdirSync, existsSync, mkdtempSync, mkdirSync, symlinkSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import defaults from '../src/js/core/defaults.js';
import { buildBlocks } from '../src/js/site/styling/build-blocks.js';

const ROOT = resolve(__dirname, '..');
const SKILL = resolve(ROOT, 'skill');
const REFS = resolve(SKILL, 'references');
const read = (p) => readFileSync(p, 'utf8');
const readIf = (p) => (existsSync(p) ? read(p) : '');
const skillMd = readIf(resolve(SKILL, 'SKILL.md'));
const ref = (name) => readIf(resolve(REFS, name));

// Every file under a folder, recursively.
const walk = (dir) =>
    existsSync(dir)
        ? readdirSync(dir).flatMap((n) => {
              const p = join(dir, n);
              return statSync(p).isDirectory() ? walk(p) : [p];
          })
        : [];

// Minimal YAML frontmatter reader: "key: value" lines, with ">" / "|" block scalars folded into one string.
function frontmatter(md) {
    const m = md.match(/^---\n([\s\S]*?)\n---\n/);
    if (!m) return null;
    const out = {};
    const lines = m[1].split('\n');
    for (let i = 0; i < lines.length; i++) {
        const kv = lines[i].match(/^([\w-]+):\s*(.*)$/);
        if (!kv) continue;
        let value = kv[2].trim();
        if (/^[>|][-+]?$/.test(value)) {
            const body = [];
            while (i + 1 < lines.length && /^\s+\S|^\s*$/.test(lines[i + 1])) body.push(lines[++i].trim());
            value = body.join(' ').trim();
        } else if (/^(['"]).*\1$/.test(value)) value = value.slice(1, -1);
        out[kv[1]] = value;
    }
    return out;
}

// Fenced blocks with their language and whether the line before the fence is the fragment marker.
function fences(md) {
    const lines = md.split('\n');
    const out = [];
    for (let i = 0; i < lines.length; i++) {
        const m = lines[i].match(/^```(\w*)\s*$/);
        if (!m) continue;
        const start = i;
        const body = [];
        for (i++; i < lines.length && !/^```\s*$/.test(lines[i]); i++) body.push(lines[i]);
        out.push({ lang: m[1], code: body.join('\n'), fragment: lines[start - 1]?.trim() === '<!-- verify:fragment -->' });
    }
    return out;
}
const balanced = (code) => {
    let depth = 0;
    for (const ch of code.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '')) {
        if (ch === '{') depth++;
        if (ch === '}' && --depth < 0) return false;
    }
    return depth === 0;
};

// Relative markdown links (no scheme, no pure anchor), without their #fragment.
const relLinks = (md) =>
    [...md.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]).filter((h) => !/^[a-z]+:/i.test(h) && !h.startsWith('#')).map((h) => h.split('#')[0]);

// A private node_modules/@andresclua/scrollbar -> repo root, so '@andresclua/scrollbar/scss' resolves as in a consumer
// project. Private (in the OS temp dir) so it never races with install-guides.test.js over the repo's node_modules.
let tmp;
beforeAll(() => {
    tmp = mkdtempSync(join(tmpdir(), 'skill-drift-'));
    mkdirSync(join(tmp, 'node_modules/@andresclua'), { recursive: true });
    symlinkSync(ROOT, join(tmp, 'node_modules/@andresclua/scrollbar'), 'dir');
});
afterAll(() => {
    if (tmp) rmSync(tmp, { recursive: true, force: true });
});

describe('SKILL.md', () => {
    it('exists with frontmatter name "scrollbar" and a non-empty description', () => {
        const fm = frontmatter(skillMd);
        expect(fm, 'SKILL.md has no YAML frontmatter').not.toBeNull();
        expect(fm.name).toBe('scrollbar');
        expect(typeof fm.description).toBe('string');
        expect(fm.description.length).toBeGreaterThan(40);
    });
    it('description says WHAT and WHEN within 1024 characters', () => {
        const { description } = frontmatter(skillMd) || {};
        expect(description.length).toBeLessThanOrEqual(1024);
        expect(description).toMatch(/\buse\b/i);
        expect(description).toMatch(/\bwhen/i);
    });
    it('keeps the question-only, conflict and no-package.json branches', () => {
        expect(skillMd, 'question-only rule').toMatch(/do not start the workflow/i);
        for (const lib of ['simplebar', 'overlayscrollbars', 'perfect-scrollbar', 'lenis']) expect(skillMd.toLowerCase(), `conflict check for ${lib}`).toContain(lib);
        expect(skillMd, 'own native-bar CSS check').toContain('::-webkit-scrollbar');
        expect(skillMd, 'no package.json branch').toMatch(/no `package\.json`/i);
        expect(skillMd, 'install side effects').toMatch(/lockfile/i);
    });
    it('has fewer than 500 lines', () => {
        expect(skillMd.length).toBeGreaterThan(0);
        expect(skillMd.split('\n').length).toBeLessThan(500);
    });
    it('says to wait for approval and to read dist/index.d.ts from node_modules', () => {
        expect(skillMd).toMatch(/wait for approval/i);
        expect(skillMd).toContain('node_modules/@andresclua/scrollbar/dist/index.d.ts');
    });
    it('links every file in references/', () => {
        const files = walk(REFS).map((p) => p.slice(SKILL.length + 1));
        expect(files.length).toBeGreaterThan(5);
        const links = new Set(relLinks(skillMd));
        for (const f of files) expect(links.has(f), `SKILL.md does not link ${f}`).toBe(true);
    });
    it('has only relative links that resolve to existing files', () => {
        const links = relLinks(skillMd);
        expect(links.length).toBeGreaterThan(0);
        for (const l of links) expect(existsSync(resolve(SKILL, l)), `broken link ${l}`).toBe(true);
    });
});

describe('references cover the library', () => {
    it('options.md names every key of defaults.js', () => {
        const md = ref('options.md');
        for (const k of Object.keys(defaults)) expect(md, `options.md misses ${k}`).toContain('`' + k + '`');
    });
    it('options.md lists every key on a table row with its default from defaults.js', () => {
        const md = ref('options.md');
        const norm = (v) => (typeof v === 'string' ? `'${v}'` : String(v));
        for (const [k, v] of Object.entries(defaults)) {
            const row = md.split('\n').find((l) => l.startsWith('| `' + k + '` |'));
            expect(row, `options.md has no table row for ${k}`).toBeTruthy();
            const cells = row.split(' | ').map((c) => c.trim());
            expect(cells[2], `default of ${k}`).toBe('`' + norm(v) + '`');
        }
    });
    it('scss-blocks.md names every mixin of _blocks.scss and _theme-blocks.scss and the theme() function', () => {
        const md = ref('scss-blocks.md');
        const names = ['_blocks.scss', '_theme-blocks.scss'].flatMap((f) =>
            [...read(resolve(ROOT, 'scss', f)).matchAll(/@mixin\s+([\w-]+)/g)].map((m) => m[1])
        );
        expect(names.length).toBeGreaterThan(7);
        for (const n of names) expect(md, `scss-blocks.md misses sb.${n}`).toContain('sb.' + n);
        expect(read(resolve(ROOT, 'scss/_theme-blocks.scss'))).toMatch(/@function theme\(/);
        expect(md).toContain('sb.theme(');
    });
    it('themes.md names every theme of _theme-data.scss', () => {
        const css = sass.compileString(`@use 'sass:map'; @use 'theme-data' as d; x { --names: #{map.keys(d.$themes)}; }`, {
            loadPaths: [resolve(ROOT, 'scss')],
        }).css;
        const names = css.match(/--names: ([^;]+);/)[1].split(/,\s*/).map((s) => s.replace(/['"]/g, '').trim());
        expect(names.length).toBe(5);
        const md = ref('themes.md');
        for (const n of names) expect(md, `themes.md misses ${n}`).toContain('`' + n + '`');
    });
    it("themes.md lists each theme's recommended style and thumb on that theme's row", () => {
        const src = read(resolve(ROOT, 'scss/_theme-data.scss'));
        const themes = [...src.matchAll(/^ {4}'([\w-]+)': \(([\s\S]*?)^ {4}\),/gm)].map((m) => ({
            name: m[1],
            style: m[2].match(/'style': '([\w-]+)'/)[1],
            thumb: m[2].match(/'thumb': ([^,\n]+),/)[1].trim(),
        }));
        expect(themes.length).toBe(5);
        const lines = ref('themes.md').split('\n');
        for (const t of themes) {
            const row = lines.find((l) => l.startsWith('| `' + t.name + '` |'));
            expect(row, `themes.md has no row for ${t.name}`).toBeTruthy();
            const cells = row.split(' | ').map((c) => c.replace(/^\|\s*|\s*\|$/g, '').trim());
            expect(cells.at(-1), `${t.name} style`).toBe('`' + t.style + '`');
            expect(cells[1], `${t.name} thumb`).toBe('`' + t.thumb + '`');
        }
    });
    it('scss-blocks.md line counts (Source / CSS) match what the Styling panel generates', () => {
        const rows = ref('scss-blocks.md').split('\n');
        const { blocks } = buildBlocks();
        expect(blocks.length).toBeGreaterThan(5);
        for (const b of blocks) {
            const row = rows.find((l) => new RegExp('^\\| `sb\\.' + b.id.replace(/-/g, '\\-') + '[(`]').test(l));
            expect(row, `scss-blocks.md has no row for sb.${b.id}`).toBeTruthy();
            expect(row.split('|')[2].trim(), `${b.id} Source / CSS lines`).toBe(`${b.lines.source} / ${b.lines.css}`);
        }
    });
    it('no file under skill/ points at a CDN', () => {
        for (const p of walk(SKILL)) {
            for (const host of ['cdn.jsdelivr', 'unpkg.com', 'cdnjs']) expect(read(p), `${p} mentions ${host}`).not.toContain(host);
        }
    });
});

describe('3.0 class names and the 2.x / 1.x migration', () => {
    const migration = ref('migration.md');
    // [2.0, 3.0] pairs: every one must be in migration.md, in this order on one table row.
    const PAIRS_2 = [
        ['c--scrollbar-a', 'scrollbar'],
        ['c--scrollbar-a__content', 'scrollbar__content'],
        ['c--scrollbar-a__overlay', 'scrollbar__wrapper'],
        ["[data-scrollbar-axis='y']", 'scrollbar__wrapper--y'],
        ["[data-scrollbar-axis='x']", 'scrollbar__wrapper--x'],
        ['[data-scrollbar-page]', 'scrollbar__wrapper--page'],
        ['c--scrollbar-a__overlay__item', 'scrollbar__item'],
        ['c--scrollbar-a--is-active', 'scrollbar--is-scrolling'],
        ['c--scrollbar-a--second', 'scrollbar--is-active'],
        ["[data-scrollbar-style='thin']", 'scrollbar--secondary'],
        ["[data-scrollbar-style='rail']", 'scrollbar--tertiary'],
        ["style: 'pill'", "style: 'primary'"],
        ["style: 'thin'", "style: 'secondary'"],
        ["style: 'rail'", "style: 'tertiary'"],
        ['sb.thin', 'sb.secondary'],
        ['sb.rail', 'sb.tertiary'],
        ['$base-class', 'removed'],
        ['baseClass', 'removed'],
        ['activeClass', 'removed'],
        ['draggingClass', 'removed'],
        ['$width', '$scrollbar-width'],
        ['$radius', '$scrollbar-radius'],
        ['$thumb', '$scrollbar-thumb'],
        ['$thumb-hover', '$scrollbar-thumb-hover'],
        ['$track', '$scrollbar-track'],
        ['$track-rail', '$scrollbar-track-rail'],
        ['$theme', '$scrollbar-theme'],
    ];
    // [1.x, 3.0] pairs.
    const PAIRS_1 = [
        ['c--scrollbar-a__track--y', 'scrollbar__wrapper scrollbar__wrapper--y'],
        ['c--scrollbar-a__track--x', 'scrollbar__wrapper scrollbar__wrapper--x'],
        ['c--scrollbar-a__track--page', 'scrollbar__wrapper--page'],
        ['c--scrollbar-a__thumb', 'scrollbar__item'],
        ['c--scrollbar-a--is-active', 'scrollbar--is-scrolling'],
        ['c--scrollbar-a--is-dragging', 'scrollbar--is-active'],
    ];
    const section = (md, heading) => {
        const i = md.indexOf(heading);
        if (i < 0) return '';
        const rest = md.slice(i + heading.length);
        const next = rest.search(/^## /m);
        return next < 0 ? rest : rest.slice(0, next);
    };
    it('migration.md exists and SKILL.md links it', () => {
        expect(existsSync(resolve(REFS, 'migration.md'))).toBe(true);
        expect(relLinks(skillMd)).toContain('references/migration.md');
    });
    it('migration.md has a 2.0 -> 3.0 table row for every pair', () => {
        const rows = section(migration, '## Names, 2.0 to 3.0').split('\n');
        for (const [from, to] of PAIRS_2) {
            const row = rows.find((l) => l.startsWith('| `' + from + '` |'));
            expect(row, `migration.md has no 2.0 row for ${from}`).toBeTruthy();
            expect(row, `${from} maps to ${to}`).toContain(to === 'removed' ? 'removed' : '`' + to + '`');
        }
    });
    it('migration.md has a 1.x -> 3.0 table row for every pair', () => {
        const rows = section(migration, '## Names, 1.x to 3.0').split('\n');
        for (const [from, to] of PAIRS_1) {
            const row = rows.find((l) => l.startsWith('| `' + from + '` |'));
            expect(row, `migration.md has no 1.x row for ${from}`).toBeTruthy();
            expect(row, `${from} maps to ${to}`).toContain('`' + to + '`');
        }
    });
    it('migration.md warns that --is-active changed meaning (scrolling in 2.0, dragging in 3.0)', () => {
        const f = migration.replace(/\s+/g, ' ');
        expect(f).toMatch(/`--is-active` changed meaning/);
        expect(f).toMatch(/`c--scrollbar-a--is-active`[^.]*scrolling[^.]*`scrollbar--is-active`[^.]*dragging/);
    });
    it('defaults.js has no class-name options and the style values the references name', () => {
        for (const k of ['baseClass', 'activeClass', 'draggingClass']) expect(defaults).not.toHaveProperty(k);
        expect(defaults.style).toBe('primary');
    });
    it('SKILL.md reads the installed version and handles 1.x and 2.x (says the names differ, offers upgrade, never upgrades silently)', () => {
        expect(skillMd).toMatch(/Installed version check/);
        expect(skillMd).toContain('node_modules/@andresclua/scrollbar/package.json');
        expect(skillMd).toMatch(/`2\.x` or `1\.x`[\s\S]{0,40}say the class names differ/i);
        expect(skillMd).toMatch(/offer two choices/i);
        expect(skillMd).toMatch(/only after the user confirms, never silently/i);
        expect(skillMd).toContain('references/migration.md');
        // The search for an existing setup also finds 2.x and 1.x names.
        expect(skillMd).toMatch(/c--scrollbar-a__overlay|data-scrollbar-axis|__overlay/);
    });
    it('SKILL.md and integration.md explain the Terra sibling class and the flexible.mjs line', () => {
        const line = "return ['content', 'table', 'slider', 'scrollbar'];";
        for (const [n, t] of [['SKILL.md', skillMd], ['integration.md', ref('integration.md')]]) {
            expect(t, n).toContain('flexible.mjs');
            expect(t, n).toContain(line);
            expect(t, n).toContain('c--scrollbar-a scrollbar');
        }
    });
    it('the pitfalls, scss-blocks and install references tell the project to override bars with the modifier form', () => {
        for (const n of ['pitfalls.md', 'scss-blocks.md', 'install.md']) expect(ref(n), n).toContain('> .scrollbar__wrapper--y');
    });
});

describe('documented limits of the runtime themes', () => {
    const readme = read(resolve(ROOT, 'readme.md'));
    const docs = { 'themes.md': ref('themes.md'), 'install.md': ref('install.md'), 'scss-blocks.md': ref('scss-blocks.md'), 'readme.md': readme };
    it('says in every doc that sb.themes themes one runtime theme per subtree (nested themes need themes.css or $theme)', () => {
        for (const [n, t] of Object.entries(docs)) {
            expect(t, n).toContain('one runtime theme per subtree');
            expect(t, `${n} points nested themes to themes.css`).toMatch(/nested different themes need `themes\.css`/i);
        }
    });
    it('says in every doc that sb.themes covers the custom-bar modes (native, simulated) only, not mode css', () => {
        for (const [n, t] of Object.entries(docs)) {
            expect(t, n).toContain('covers the custom-bar modes (`native`, `simulated`) only');
            expect(t, `${n} points mode css to themes.css or $theme`).toMatch(/`mode: 'css'`[^.]*`themes\.css`[^.]*`\$scrollbar-theme`/);
        }
    });
    it('no doc claims the theme attribute works on "any ancestor" without the caveat', () => {
        for (const [n, t] of Object.entries(docs)) {
            for (const m of t.matchAll(/any ancestor/g)) {
                const around = t.slice(Math.max(0, m.index - 400), m.index + 400);
                expect(around, `${n}: "any ancestor" without the nested caveat`).toContain('one runtime theme per subtree');
            }
        }
    });
    it('explains that configuring the module twice fails, with the real Sass message', () => {
        const msg = "This module was already loaded, so it can't be configured using \"with\"";
        mkdirSync(join(tmp, 'src'), { recursive: true });
        writeFileSync(join(tmp, 'src/_a.scss'), "@use '@andresclua/scrollbar/scss' as sb;\n");
        writeFileSync(join(tmp, 'src/b.scss'), "@use 'a';\n@use '@andresclua/scrollbar/scss' as sb with ($scrollbar-theme: neon);\n");
        expect(() => sass.compile(join(tmp, 'src/b.scss'), { loadPaths: [join(tmp, 'node_modules')] })).toThrow(msg.replace(/"/g, '"'));
        for (const n of ['install.md', 'scss-blocks.md']) {
            expect(docs[n].toLowerCase(), n).toContain('configure the module once, in the first file that loads it');
            expect(docs[n], n).toContain(msg);
        }
    });
    it('warns about the fixed rail and thin mixins with sb.themes', () => {
        for (const n of ['install.md', 'pitfalls.md']) {
            const t = n === 'pitfalls.md' ? ref(n) : docs[n];
            expect(t, n).toContain('use the keyed (non-fixed) mixins with `sb.themes`');
        }
    });
    it('SKILL.md says the class names are fixed and the style option owns the variant modifier', () => {
        expect(skillMd).toMatch(/class names are fixed/i);
        expect(skillMd).toMatch(/`style` option owns the variant modifier/);
    });
    it('options.md and pitfalls.md say simulated drops wheel easing under prefers-reduced-motion', () => {
        const opt = ref('options.md').split('\n');
        for (const key of ['mode', 'lerp']) {
            const row = opt.find((l) => l.startsWith('| `' + key + '` |'));
            expect(row, `options.md ${key}`).toMatch(/prefers-reduced-motion/);
        }
        expect(ref('pitfalls.md').split('\n').some((l) => /prefers-reduced-motion/.test(l) && /`simulated`/.test(l) && /wheel easing/.test(l))).toBe(true);
    });
    it('SKILL.md ties npm init -y to the explicit yes and makes the outside-the-project option ask for a location', () => {
        expect(skillMd).toMatch(/option 1[^\n]*explicit "yes"[^\n]*`npm init -y`[^\n]*`package\.json`/);
        expect(skillMd).toMatch(/outside the project[^\n]*ask the user for the location[^\n]*no default[^\n]*before any write/);
    });
    it('install.md "Which path to choose" does not use a check that the copied minimum also passes', () => {
        const g = ref('install.md');
        expect(g).not.toContain("console.log(thumb ? 'CSS with variables' : 'SCSS or copied rules');");
        expect(g).toContain('style.css or the copied variables block');
    });
});

describe('themes.md table matches _theme-data.scss on every column', () => {
    const src = read(resolve(ROOT, 'scss/_theme-data.scss'));
    const themes = [...src.matchAll(/^ {4}'([\w-]+)': \(([\s\S]*?)^ {4}\),/gm)].map((m) => {
        const get = (k) => m[2].match(new RegExp(`'${k}': ([^,\\n]+),`))[1].trim().replace(/^'(.*)'$/, '$1');
        return { name: m[1], ...Object.fromEntries(['thumb', 'thumb-hover', 'track', 'track-rail', 'width', 'radius', 'style'].map((k) => [k, get(k)])) };
    });
    // The docs write rgba(r, g, b, a) as rgb(r g b / a) and drop trailing zeros.
    const norm = (v) => v.replace(/rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/, 'rgb($1 $2 $3 / $4)');
    it('has every column of every theme row', () => {
        expect(themes.length).toBe(5);
        const rows = ref('themes.md').split('\n');
        const cols = ['thumb', 'thumb-hover', 'track', 'track-rail', 'width', 'radius', 'style'];
        for (const t of themes) {
            const row = rows.find((l) => l.startsWith('| `' + t.name + '` |'));
            expect(row, t.name).toBeTruthy();
            const cells = row.split('|').slice(1, -1).map((c) => c.trim());
            expect(cells.length).toBe(8);
            cols.forEach((k, i) => expect(cells[i + 1], `${t.name} ${k}`).toBe('`' + norm(t[k]) + '`'));
        }
    });
    it('the themes whose track is transparent are exactly the ones the rail caveats name', () => {
        const transparent = themes.filter((t) => t.track === 'transparent').map((t) => t.name).sort();
        expect(transparent).toEqual(['dark', 'light']);
        const named = (text) => {
            const sentence = text.match(/[^.]*(?:set|sets) (?:a )?`?(?:--scrollbar-)?track(?:: )?`?[^.]*transparent[^.]*\./i)?.[0] || text.match(/[^.]*`transparent`[^.]*\./)?.[0] || '';
            return themes.map((t) => t.name).filter((n) => sentence.includes('`' + n + '`')).sort();
        };
        for (const [n, text] of [['themes.md', ref('themes.md')], ['install.md', ref('install.md')], ['readme.md', read(resolve(ROOT, 'readme.md'))]]) {
            expect(named(text), `${n} rail caveat names the transparent themes`).toEqual(transparent);
        }
    });
});

// install.md is verified by tests/install-guides.test.js; SKILL.md and every other reference are verified here.
const others = [
    { name: 'SKILL.md', blocks: fences(skillMd) },
    ...walk(REFS)
        .filter((p) => p.endsWith('.md') && !p.endsWith('install.md'))
        .map((p) => ({ name: p.slice(REFS.length + 1), blocks: fences(read(p)) })),
];

describe('reference examples compile', () => {
    it('there are examples to check', () => {
        expect(others.flatMap((o) => o.blocks).filter((b) => b.lang === 'scss').length).toBeGreaterThan(3);
    });
    for (const { name, blocks } of others) {
        blocks.forEach((b, i) => {
            const first = (b.code.split('\n').find((l) => l.trim()) || '').slice(0, 40);
            if (b.lang === 'scss') {
                it(`${name} scss #${i + 1} ${b.fragment ? 'is a balanced fragment' : 'compiles'} (${first})`, () => {
                    if (b.fragment) return expect(balanced(b.code)).toBe(true);
                    const { css } = sass.compileString(b.code, { loadPaths: [join(tmp, 'node_modules')] });
                    expect(css.length).toBeGreaterThan(0);
                });
            }
            if (b.lang === 'css') {
                it(`${name} css #${i + 1} parses (${first})`, () => {
                    expect(balanced(b.code)).toBe(true);
                    expect(sass.compileString(b.code).css.length).toBeGreaterThan(0);
                });
            }
            // JS, TS, JSX and the <script> parts of Vue and Astro files: a syntax check with esbuild.
            const scripts = {
                js: () => [[b.code, 'js']],
                ts: () => [[b.code, 'ts']],
                jsx: () => [[b.code, 'jsx']],
                tsx: () => [[b.code, 'tsx']],
                vue: () => [...b.code.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((m) => [m[1], /lang="ts"/.test(m[0]) ? 'ts' : 'js']),
                astro: () => [
                    ...(b.code.match(/^---\n([\s\S]*?)\n---/) ? [[b.code.match(/^---\n([\s\S]*?)\n---/)[1], 'ts']] : []),
                    ...[...b.code.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => [m[1], 'ts']),
                ],
            }[b.lang];
            if (scripts) {
                it(`${name} ${b.lang} #${i + 1} parses (${first})`, async () => {
                    const parts = scripts();
                    expect(parts.length).toBeGreaterThan(0);
                    for (const [code, loader] of parts) await transformWithEsbuild(code, `x.${loader}`, { loader });
                });
            }
        });
    }
});
