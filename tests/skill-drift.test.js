// @vitest-environment node
// (esbuild, used for the JS syntax checks, refuses to load under jsdom.)
// Drift guard for the Claude Code skill in skill/: its references must name every option, block, theme and file the
// library really ships, and every SCSS and JS example in them must compile or parse.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import * as sass from 'sass';
import { transformWithEsbuild } from 'vite';
import { readFileSync, readdirSync, existsSync, mkdtempSync, mkdirSync, symlinkSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import defaults from '../src/js/core/defaults.js';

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
    it('no file under skill/ points at a CDN', () => {
        for (const p of walk(SKILL)) {
            for (const host of ['cdn.jsdelivr', 'unpkg.com', 'cdnjs']) expect(read(p), `${p} mentions ${host}`).not.toContain(host);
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
