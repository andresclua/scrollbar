import { describe, it, expect } from 'vitest';
import * as sass from 'sass';
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { ruleSet } from './helpers-css.js';
import { THEMES } from '../src/js/site/examples/support/themes-data.js';

const NAMES = ['light', 'dark', 'neon', 'paper', 'glass'];
const KEYS = ['thumb', 'thumb-hover', 'track', 'track-rail', 'width', 'radius', 'style'];
const B = '.c--scrollbar-a';

const compile = (body, withArgs = '') =>
    sass.compileString(`@use 'sass:map'; @use 'index' as sb${withArgs ? ' with ' + withArgs : ''}; ${body}`, { loadPaths: ['scss'] }).css;

// Normalizes any color notation to "r,g,b,a" so Sass output and the JS data compare equal.
function norm(v) {
    v = v.trim().toLowerCase();
    if (v === 'transparent') return '0,0,0,0';
    if (v.startsWith('#')) {
        const h = v.slice(1);
        const n = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
        return [...n, 1].join(',');
    }
    const nums = v.match(/[\d.]+/g).map(Number);
    return [nums[0], nums[1], nums[2], nums[3] ?? 1].join(',');
}

describe('$themes map', () => {
    it('has the five names and the seven keys per theme', () => {
        const out = compile(`.x { names: map.keys(sb.$themes); }`);
        const names = out.match(/names: ([^;]+);/)[1].split(',').map((s) => s.trim().replace(/"/g, ''));
        expect(names).toEqual(NAMES);
        NAMES.forEach((n) => {
            KEYS.forEach((k) => {
                const css = compile(`.x { v: inspect(map.get(sb.theme(${n}), '${k}')); }`);
                expect(css).not.toMatch(/v: null/);
            });
            const keys = compile(`.x { k: map.keys(sb.theme(${n})); }`).match(/k: ([^;]+);/)[1];
            expect(keys.split(',').length).toBe(7);
        });
    });
});

describe('$theme config', () => {
    it('derives the defaults from the theme', () => {
        const css = compile('@include sb.base;', '($theme: neon)');
        const r = ruleSet(css).filter((x) => x.startsWith(`|${B}__thumb|`));
        expect(r[0]).toContain('background: #2ef2ff');
        const track = ruleSet(css).find((x) => x.startsWith(`|${B}__track--y,`) || x.includes('__track--y, '));
        expect(track).toContain('rgba(255, 47, 178, 0.28)');
    });
    it('an explicit $thumb wins over the theme', () => {
        const css = compile('@include sb.base;', '($theme: neon, $thumb: red)');
        expect(css).toContain('background: red');
        expect(css).not.toContain('#2ef2ff');
    });
    it('theme width and radius feed the base block', () => {
        const css = compile('@include sb.base;', '($theme: paper)');
        expect(css).toMatch(/width: 10px/);
    });
    it('an unknown theme is an error', () => {
        expect(() => compile('@include sb.base;', '($theme: nope)')).toThrow();
    });
});

describe('themes mixin (literal values)', () => {
    const css = compile('@include sb.themes;');
    const rules = ruleSet(css);
    it('emits four scoped selectors per theme, no var()', () => {
        expect(css).not.toContain('var(');
        NAMES.forEach((n) => {
            const s = `[data-scrollbar-theme=${n}] ${B}`;
            [`${s}__thumb`, `${s}__track--y`, `${s}__track--x`, `${s}__track--page`].forEach((sel) => {
                expect(rules.some((r) => r.split('|')[1].split(', ').includes(sel)), sel).toBe(true);
            });
        });
    });
    it('thumb carries the theme thumb value; hover carries thumb-hover', () => {
        const t = THEMES.find((x) => x.id === 'neon');
        const thumb = rules.find((r) => r.split('|')[1] === `[data-scrollbar-theme=neon] ${B}__thumb`);
        expect(norm(thumb.match(/background: ([^;]+)/)[1])).toBe(norm(t.vars['--scrollbar-thumb']));
        const hov = rules.find((r) => r.split('|')[1] === `[data-scrollbar-theme=neon] ${B}__thumb:hover`);
        expect(norm(hov.match(/background: ([^;]+)/)[1])).toBe(norm(t.vars['--scrollbar-thumb-hover']));
    });
    it('does not generate anything from the style field', () => {
        expect(css).not.toMatch(/data-scrollbar-style/);
    });
});

function parseBlocks(css) {
    const out = {};
    for (const m of css.matchAll(/\[data-scrollbar-theme=["']?(\w+)["']?\]\s*\{([^}]*)\}/g)) {
        out[m[1]] = Object.fromEntries(
            m[2].split(';').map((d) => d.trim()).filter(Boolean).map((d) => {
                const i = d.indexOf(':');
                return [d.slice(0, i).trim(), d.slice(i + 1).trim()];
            }),
        );
    }
    return out;
}

describe('themes-vars and scss/themes.scss', () => {
    const css = sass.compile('scss/themes.scss').css;
    const blocks = parseBlocks(css);
    it('emits one block per theme with the four variables', () => {
        expect(Object.keys(blocks)).toEqual(NAMES);
        NAMES.forEach((n) =>
            expect(Object.keys(blocks[n]).sort()).toEqual(
                ['--scrollbar-thumb', '--scrollbar-thumb-hover', '--scrollbar-track', '--scrollbar-track-rail'],
            ),
        );
    });
    it('matches the scrollbar values in themes-data.js', () => {
        THEMES.forEach((t) => {
            ['--scrollbar-thumb', '--scrollbar-thumb-hover', '--scrollbar-track', '--scrollbar-track-rail'].forEach((k) =>
                expect(norm(blocks[t.id][k]), `${t.id} ${k}`).toBe(norm(t.vars[k])),
            );
            const src = compile(`.x { w: map.get(sb.theme(${t.id}), 'width'); s: map.get(sb.theme(${t.id}), 'style'); }`);
            expect(src).toContain(`w: ${t.width}px`);
            expect(src).toContain(`s: "${t.style}"`);
        });
    });
});

describe('library build', () => {
    it('writes dist/themes.css after emptyOutDir and keeps style.css', () => {
        execSync('npm run build', { stdio: 'pipe' });
        expect(existsSync('dist/style.css')).toBe(true);
        expect(existsSync('dist/themes.css')).toBe(true);
        expect(Object.keys(parseBlocks(readFileSync('dist/themes.css', 'utf8')))).toEqual(NAMES);
    }, 180000);
});
