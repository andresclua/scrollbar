import { describe, it, expect } from 'vitest';
import * as sass from 'sass';
import { existsSync, readFileSync } from 'node:fs';
import { ruleSet, ruleList, specificity, cmp } from './helpers-css.js';
import { THEMES } from '../src/js/site/examples/support/themes-data.js';

const NAMES = ['light', 'dark', 'neon', 'paper', 'glass'];
const KEYS = ['thumb', 'thumb-hover', 'track', 'track-rail', 'width', 'radius', 'style'];
const B = '.c--scrollbar-a';
const OV = `${B}__overlay`;
const Y = '[data-scrollbar-axis=y]';
const X = '[data-scrollbar-axis=x]';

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
        const r = ruleSet(css).filter((x) => x.startsWith(`|${OV}__item|`));
        expect(r[0]).toContain('background: #2ef2ff');
        const track = ruleSet(css).find((x) => x.startsWith(`|${OV}${Y},`));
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
    it('emits the scoped item and overlay selectors per theme, no var()', () => {
        expect(css).not.toContain('var(');
        NAMES.forEach((n) => {
            const s = `[data-scrollbar-theme=${n}] ${B}`;
            [`${s}__overlay__item`, `${s}${'__overlay'}${Y}`, `${s}__overlay${X}`, `${s}__overlay[data-scrollbar-page]`].forEach((sel) => {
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
            expect(bg(`${a} ${OV}__item`), t.id).toBe(v('--scrollbar-thumb'));
            expect(bg(`${a} ${OV}__item:hover`), t.id).toBe(v('--scrollbar-thumb-hover'));
            ['[data-scrollbar-axis=y]', '[data-scrollbar-axis=x]', '[data-scrollbar-page]'].forEach((k) => expect(bg(`${a} ${OV}${k}`), t.id).toBe(v('--scrollbar-track')));
            // dragging keeps the hover color (descendant and same-element forms)
            expect(bg(`${a} ${B}--second ${OV}__item`), t.id).toBe(v('--scrollbar-thumb-hover'));
            expect(bg(`${a}${B}--second ${OV}__item`), t.id).toBe(v('--scrollbar-thumb-hover'));
            // rail keeps track-rail (descendant and same-element forms)
            ['y', 'x'].forEach((k) => {
                expect(bg(`${a} [data-scrollbar-style=rail] > ${OV}[data-scrollbar-axis=${k}]`), t.id).toBe(v('--scrollbar-track-rail'));
                expect(bg(`${a}[data-scrollbar-style=rail] > ${OV}[data-scrollbar-axis=${k}]`), t.id).toBe(v('--scrollbar-track-rail'));
            });
        });
    });
    it('selector specificities, re-derived for the overlay selectors (+1 class level vs 1.0.0 on overlay rules only)', () => {
        // The axis attribute adds one level to every overlay rule; item (thumb) rules keep their 1.0.0 numbers.
        // base: overlay (0,2,0), item (0,1,0), item hover / dragging (0,2,0), rail (0,3,0), thin (0,3,0)
        expect(specificity(`${OV}${Y}`)).toEqual([0, 2, 0]);
        expect(specificity(`${OV}__item`)).toEqual([0, 1, 0]);
        expect(specificity(`${B}--second ${OV}__item`)).toEqual([0, 2, 0]);
        expect(specificity(`[data-scrollbar-style=rail] > ${OV}${Y}`)).toEqual([0, 3, 0]);
        expect(specificity(`[data-scrollbar-style=thin] > ${OV}${Y}`)).toEqual([0, 3, 0]);
        // themed: track (0,3,0), item (0,2,0), item hover and dragging (0,3,0), themed rail (0,4,0)
        expect(specificity(`[data-scrollbar-theme=x] ${OV}${Y}`)).toEqual([0, 3, 0]);
        expect(specificity(`[data-scrollbar-theme=x] ${OV}__item`)).toEqual([0, 2, 0]);
        expect(specificity(`[data-scrollbar-theme=x] ${B}--second ${OV}__item`)).toEqual([0, 3, 0]);
        expect(specificity(`[data-scrollbar-theme=x]${B}--second ${OV}__item`)).toEqual([0, 3, 0]);
        expect(specificity(`[data-scrollbar-theme=x] [data-scrollbar-style=rail] > ${OV}${Y}`)).toEqual([0, 4, 0]);
        expect(specificity(`[data-scrollbar-theme=x][data-scrollbar-style=rail] > ${OV}${Y}`)).toEqual([0, 4, 0]);
        // :is() counts as its most specific argument
        expect(specificity(`[data-scrollbar-autohide] > :is(${OV}${Y}, ${OV}${X}):hover`)).toEqual([0, 4, 0]);
    });
    // Cascade outcomes over the real compiled output (sb.all then sb.themes, the order a consumer loads them in):
    // for each (winner, loser) pair on the same element and property, the winner has higher specificity, or ties and
    // comes later in the stylesheet.
    describe('cascade outcomes on the compiled rules', () => {
        const all = ruleList(compile('@include sb.all; @include sb.themes;'));
        const head = (r) => r.split('|')[1];
        // Splits a selector list on its top-level commas (commas inside :is() stay).
        const splitTop = (h) => h.split(/,\s(?![^()]*\))/);
        const index = (sel) => {
            const i = all.findIndex((r) => head(r).split(', ').includes(sel) && !r.startsWith('@'));
            expect(i, sel).toBeGreaterThanOrEqual(0);
            return i;
        };
        const beats = (win, lose) => {
            const c = cmp(specificity(win), specificity(lose));
            return c > 0 || (c === 0 && index(win) > index(lose));
        };
        const T = '[data-scrollbar-theme=neon]';
        it.each([
            ['thin beats the base width', `[data-scrollbar-style=thin] > ${OV}${Y}`, `${OV}${Y}`],
            ['thin beats the base height', `[data-scrollbar-style=thin] > ${OV}${X}`, `${OV}${X}`],
            ['rail beats the base track background', `[data-scrollbar-style=rail] > ${OV}${Y}`, `${OV}${Y}`],
            ['themed track beats the base track', `${T} ${OV}${Y}`, `${OV}${Y}`],
            ['themed track beats the base rail', `${T} ${OV}${Y}`, `[data-scrollbar-style=rail] > ${OV}${Y}`],
            ['themed rail beats the themed track', `${T} [data-scrollbar-style=rail] > ${OV}${Y}`, `${T} ${OV}${Y}`],
            ['same-element themed rail beats the themed track', `${T}[data-scrollbar-style=rail] > ${OV}${X}`, `${T} ${OV}${X}`],
            ['themed item beats the base item', `${T} ${OV}__item`, `${OV}__item`],
            ['themed hover beats the themed item', `${T} ${OV}__item:hover`, `${T} ${OV}__item`],
            ['themed dragging beats the themed item', `${T} ${B}--second ${OV}__item`, `${T} ${OV}__item`],
            ['themed dragging beats the base dragging', `${T} ${B}--second ${OV}__item`, `${B}--second ${OV}__item`],
            ['same-element themed dragging beats the themed item', `${T}${B}--second ${OV}__item`, `${T} ${OV}__item`],
            ['base dragging beats the base item', `${B}--second ${OV}__item`, `${OV}__item`],
        ])('%s', (_n, win, lose) => {
            expect(beats(win, lose)).toBe(true);
            expect(beats(lose, win)).toBe(false);
        });
        it('the autohide restore rules beat the autohide hide rule on every state', () => {
            const hide = `[data-scrollbar-autohide] > ${OV}${Y}`;
            const restore = all.find((r) => r.includes(':is(') && r.endsWith('opacity: 1'));
            splitTop(head(restore)).forEach((sel) => {
                expect(cmp(specificity(sel), specificity(hide)), sel).toBeGreaterThan(0);
            });
        });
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

describe('library build (built once by tests/global-setup.js)', () => {
    it('writes dist/themes.css after emptyOutDir and keeps style.css', () => {
        expect(existsSync('dist/style.css')).toBe(true);
        expect(existsSync('dist/themes.css')).toBe(true);
        expect(Object.keys(parseBlocks(readFileSync('dist/themes.css', 'utf8')))).toEqual(NAMES);
    });
});
