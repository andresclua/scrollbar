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
    sass.compileString(`@use 'sass:map'; @use 'sass:meta'; @use 'index' as sb${withArgs ? ' with ' + withArgs : ''}; ${body}`, { loadPaths: ['scss'] }).css;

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

// Specificity [a, b, c] of a simple selector (ids, classes/attributes/pseudo-classes, types).
function specificity(sel) {
    const t = sel.replace(/\[[^\]]*\]/g, '.a').replace(/::?[\w-]+/g, (m) => (m === ':root' ? '.r' : m.startsWith('::') ? '*' : '.p'));
    return [(t.match(/#[\w-]+/g) || []).length, (t.match(/\.[\w-]+/g) || []).length, (t.match(/(^|[\s>+~])[a-z][\w-]*/gi) || []).length + (t.match(/\*/g) || []).length];
}

// Value of a custom property on `html[data-scrollbar-theme=<theme>]`: flat rules only (no at-rules, no combinators).
function resolveVar(css, prop, theme) {
    let best = null;
    css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/([^{}@]+)\{([^{}]*)\}/g, (_, selectors, body) => {
        const m = body.match(new RegExp(`${prop}\\s*:\\s*([^;]+)`));
        if (!m) return;
        selectors.split(',').map((x) => x.trim()).forEach((sel, i, all) => {
            if (/[\s>+~()]/.test(sel)) return;
            const tokens = sel.match(/:root|html|\[[^\]]*\]/g) || [];
            if (tokens.join('') !== sel) return;
            const ok = tokens.every((tk) => tk === ':root' || tk === 'html' || tk.replace(/["']/g, '') === `[data-scrollbar-theme=${theme}]`);
            if (!ok) return;
            const sp = specificity(sel);
            if (!best || sp[0] > best.sp[0] || (sp[0] === best.sp[0] && (sp[1] > best.sp[1] || (sp[1] === best.sp[1] && sp[2] >= best.sp[2])))) best = { sp, value: m[1].trim() };
        });
    });
    return best && best.value;
}

describe('$themes map', () => {
    it('has the five names and the seven keys per theme', () => {
        const out = compile(`.x { names: map.keys(sb.$themes); }`);
        const names = out.match(/names: ([^;]+);/)[1].split(',').map((s) => s.trim().replace(/"/g, ''));
        expect(names).toEqual(NAMES);
        NAMES.forEach((n) => {
            KEYS.forEach((k) => {
                const css = compile(`.x { v: meta.inspect(map.get(sb.theme(${n}), '${k}')); }`);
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
    const bg = (sel) => {
        const r = rules.find((x) => x.split('|')[1].split(', ').includes(sel));
        return r && norm(r.match(/background: ([^;]+)/)[1]);
    };
    it('carries the literal thumb, thumb-hover, track and track-rail values of all five themes', () => {
        THEMES.forEach((t) => {
            const a = `[data-scrollbar-theme=${t.id}]`;
            const v = (k) => norm(t.vars[k]);
            expect(bg(`${a} ${B}__thumb`), t.id).toBe(v('--scrollbar-thumb'));
            expect(bg(`${a} ${B}__thumb:hover`), t.id).toBe(v('--scrollbar-thumb-hover'));
            ['y', 'x', 'page'].forEach((k) => expect(bg(`${a} ${B}__track--${k}`), t.id).toBe(v('--scrollbar-track')));
            // dragging keeps the hover color (descendant and same-element forms)
            expect(bg(`${a} ${B}--is-dragging ${B}__thumb`), t.id).toBe(v('--scrollbar-thumb-hover'));
            expect(bg(`${a}${B}--is-dragging ${B}__thumb`), t.id).toBe(v('--scrollbar-thumb-hover'));
            // rail keeps track-rail (descendant and same-element forms)
            ['y', 'x'].forEach((k) => {
                expect(bg(`${a} [data-scrollbar-style=rail] > ${B}__track--${k}`), t.id).toBe(v('--scrollbar-track-rail'));
                expect(bg(`${a}[data-scrollbar-style=rail] > ${B}__track--${k}`), t.id).toBe(v('--scrollbar-track-rail'));
            });
        });
    });
    it('themed dragging and rail rules outrank the base ones and the themed track/thumb rules', () => {
        expect(specificity(`[data-scrollbar-theme=x] ${B}--is-dragging ${B}__thumb`)).toEqual([0, 3, 0]);
        expect(specificity(`[data-scrollbar-theme=x] [data-scrollbar-style=rail] > ${B}__track--y`)).toEqual([0, 3, 0]);
        expect(specificity(`[data-scrollbar-theme=x]${B}--is-dragging ${B}__thumb`)).toEqual([0, 3, 0]);
        expect(specificity(`[data-scrollbar-theme=x][data-scrollbar-style=rail] > ${B}__track--y`)).toEqual([0, 3, 0]);
        // base: dragging (0,2,0), rail (0,2,0); themed track (0,2,0)
        expect(specificity(`${B}--is-dragging ${B}__thumb`)).toEqual([0, 2, 0]);
        expect(specificity(`[data-scrollbar-style=rail] > ${B}__track--y`)).toEqual([0, 2, 0]);
    });
    it('does not generate anything from the style field', () => {
        // rail rules key on the host's style attribute (a runtime choice); the theme's own style value emits nothing
        expect([...new Set(css.match(/data-scrollbar-style=\w+/g))]).toEqual(['data-scrollbar-style=rail']);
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

describe('cascade: html[data-scrollbar-theme] vs :root defaults', () => {
    const style = sass.compile('src/scss/style.scss').css;
    const themes = sass.compile('scss/themes.scss').css;
    const neon = THEMES.find((t) => t.id === 'neon').vars;
    it('emits the :root form in the selector list', () => {
        NAMES.forEach((n) => expect(themes).toContain(`:root[data-scrollbar-theme=${n}],\n[data-scrollbar-theme=${n}] {`));
    });
    it.each([
        ['style.css then themes.css', style + '\n' + themes],
        ['themes.css then style.css', themes + '\n' + style],
    ])('theme wins on <html> regardless of order (%s)', (_, css) => {
        expect(norm(resolveVar(css, '--scrollbar-thumb', 'neon'))).toBe(norm(neon['--scrollbar-thumb']));
        expect(norm(resolveVar(css, '--scrollbar-thumb-hover', 'neon'))).toBe(norm(neon['--scrollbar-thumb-hover']));
    });
    it('the resolver does see the :root default when no theme applies', () => {
        expect(resolveVar(style, '--scrollbar-thumb', 'neon')).toMatch(/128/);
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
