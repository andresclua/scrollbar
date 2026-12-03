import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as sass from 'sass';
import { existsSync, readFileSync } from 'node:fs';
import { ruleSet, ruleList, specificity, cmp } from './helpers-css.js';
import { THEMES } from '../src/js/site/examples/support/themes-data.js';
import Scrollbar from '../src/js/core/Scrollbar.js';
import { mockLayout, mockTrackLength } from './helpers.js';

const NAMES = ['light', 'dark', 'neon', 'paper', 'glass'];
const KEYS = ['thumb', 'thumb-hover', 'track', 'track-rail', 'width', 'radius', 'style'];
const W = '.scrollbar__wrapper';
const Y = `${W}--y`;
const X = `${W}--x`;
const ITEM = '.scrollbar__item';
const DRAG = '.scrollbar--is-active';
const SEC = '.scrollbar--secondary';
const TER = '.scrollbar--tertiary';
const head = (r) => r.split('|')[1];
// Splits a selector list on its top-level commas (commas inside :is() stay).
const splitTop = (h) => h.split(/,\s*(?![^()]*\))/);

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

describe('$scrollbar-theme config', () => {
    it('derives the defaults from the theme', () => {
        const css = compile('@include sb.base;', '($scrollbar-theme: neon)');
        const r = ruleSet(css).filter((x) => x.startsWith(`|${ITEM}|`));
        expect(r[0]).toContain('background: #2ef2ff');
        const track = ruleSet(css).find((x) => x.startsWith(`|${Y},`));
        expect(track).toContain('rgba(255, 47, 178, 0.28)');
    });
    it('an explicit $scrollbar-thumb wins over the theme', () => {
        const css = compile('@include sb.base;', '($scrollbar-theme: neon, $scrollbar-thumb: red)');
        expect(css).toContain('background: red');
        expect(css).not.toContain('#2ef2ff');
    });
    it('theme width and radius feed the base block', () => {
        const css = compile('@include sb.base;', '($scrollbar-theme: paper)');
        expect(css).toMatch(/width: 10px/);
        expect(css).toMatch(/border-radius: 2px/);
    });
    it('an unknown theme is an error naming the variable and the available themes', () => {
        expect(() => compile('@include sb.base;', '($scrollbar-theme: nope)')).toThrow(
            /Unknown \$scrollbar-theme "nope"\. Available: light, dark, neon, paper, glass\./,
        );
    });
});

describe('theme data style values (pill -> primary, thin -> secondary, rail -> tertiary)', () => {
    it('recommends the 3.0 variant names', () => {
        const expected = { light: 'primary', dark: 'primary', neon: 'tertiary', paper: 'secondary', glass: 'primary' };
        NAMES.forEach((n) => {
            expect(compile(`.x { s: map.get(sb.theme(${n}), 'style'); }`), n).toContain(`s: "${expected[n]}"`);
        });
    });
});

describe('themes mixin (literal values)', () => {
    const css = compile('@include sb.themes;');
    const rules = ruleSet(css);
    it('emits the scoped item and wrapper selectors per theme, no var()', () => {
        expect(css).not.toContain('var(');
        NAMES.forEach((n) => {
            const a = `[data-scrollbar-theme=${n}]`;
            [`${a} ${ITEM}`, `${a} ${Y}`, `${a} ${X}`, `${a} ${W}--page`].forEach((sel) => {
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
            expect(bg(`${a} ${ITEM}`), t.id).toBe(v('--scrollbar-thumb'));
            expect(bg(`${a} ${ITEM}:hover`), t.id).toBe(v('--scrollbar-thumb-hover'));
            [Y, X, `${W}--page`].forEach((k) => expect(bg(`${a} ${k}`), t.id).toBe(v('--scrollbar-track')));
            // dragging keeps the hover color (descendant and same-element forms)
            expect(bg(`${a} ${DRAG} ${ITEM}`), t.id).toBe(v('--scrollbar-thumb-hover'));
            expect(bg(`${a}${DRAG} ${ITEM}`), t.id).toBe(v('--scrollbar-thumb-hover'));
            // tertiary keeps track-rail (descendant and same-element forms)
            [Y, X].forEach((k) => {
                expect(bg(`${a} ${TER} > ${k}`), t.id).toBe(v('--scrollbar-track-rail'));
                expect(bg(`${a}${TER} > ${k}`), t.id).toBe(v('--scrollbar-track-rail'));
            });
        });
    });
    it('selector specificities, re-derived for 3.0 (wrapper rules drop one class level vs 2.0, item rules keep theirs)', () => {
        // 2.0 keyed wrappers on __overlay[data-scrollbar-axis] (+1) and variants on [data-scrollbar-style] (same level as
        // the 3.0 modifier class). 3.0 axis is a modifier class, so every wrapper rule is one level lower than in 2.0,
        // uniformly: the relative order of every pair below is unchanged (each is asserted in the cascade block).
        // base: wrapper (0,1,0) [2.0: (0,2,0)], item (0,1,0), item hover / dragging (0,2,0)
        expect(specificity(Y)).toEqual([0, 1, 0]);
        expect(specificity(ITEM)).toEqual([0, 1, 0]);
        expect(specificity(`${ITEM}:hover`)).toEqual([0, 2, 0]);
        expect(specificity(`${DRAG} ${ITEM}`)).toEqual([0, 2, 0]);
        // tertiary, secondary (0,2,0) [2.0: (0,3,0)]
        expect(specificity(`${TER} > ${Y}`)).toEqual([0, 2, 0]);
        expect(specificity(`${SEC} > ${Y}`)).toEqual([0, 2, 0]);
        // themed: track (0,2,0) [2.0: (0,3,0)], item (0,2,0), item hover and dragging (0,3,0), themed tertiary (0,3,0) [2.0: (0,4,0)]
        expect(specificity(`[data-scrollbar-theme=x] ${Y}`)).toEqual([0, 2, 0]);
        expect(specificity(`[data-scrollbar-theme=x] ${ITEM}`)).toEqual([0, 2, 0]);
        expect(specificity(`[data-scrollbar-theme=x] ${ITEM}:hover`)).toEqual([0, 3, 0]);
        expect(specificity(`[data-scrollbar-theme=x] ${DRAG} ${ITEM}`)).toEqual([0, 3, 0]);
        expect(specificity(`[data-scrollbar-theme=x]${DRAG} ${ITEM}`)).toEqual([0, 3, 0]);
        expect(specificity(`[data-scrollbar-theme=x] ${TER} > ${Y}`)).toEqual([0, 3, 0]);
        expect(specificity(`[data-scrollbar-theme=x]${TER} > ${Y}`)).toEqual([0, 3, 0]);
        // autohide: hide (0,2,0) [2.0: (0,3,0)]; restores (0,3,0), (0,3,0), (0,4,0) [2.0: (0,4,0), (0,4,0), (0,5,0)]
        expect(specificity(`[data-scrollbar-autohide] > ${Y}`)).toEqual([0, 2, 0]);
        expect(specificity(`[data-scrollbar-autohide]:is(.scrollbar--is-scrolling, ${DRAG}) > :is(${Y}, ${X})`)).toEqual([0, 3, 0]);
        expect(specificity(`[data-scrollbar-autohide] > :is(${Y}, ${X}):hover`)).toEqual([0, 3, 0]);
        expect(specificity(`.scrollbar[data-scrollbar-autohide]:hover > :is(${Y}, ${X})`)).toEqual([0, 4, 0]);
    });
    // Cascade outcomes over the real compiled output (sb.all then sb.themes, the order a consumer loads them in):
    // for each (winner, loser) pair on the same element and property, the winner has higher specificity, or ties and
    // comes later in the stylesheet.
    describe('cascade outcomes on the compiled rules', () => {
        const all = ruleList(compile('@include sb.all; @include sb.themes;'));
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
            // 2.0 pairs, renamed (thin -> secondary, rail -> tertiary, --second -> --is-active). Spec in brackets.
            ['secondary beats the base width [(0,2,0) > (0,1,0)]', `${SEC} > ${Y}`, Y],
            ['secondary beats the base height [(0,2,0) > (0,1,0)]', `${SEC} > ${X}`, X],
            ['tertiary beats the base track background [(0,2,0) > (0,1,0)]', `${TER} > ${Y}`, Y],
            ['themed track beats the base track [(0,2,0) > (0,1,0)]', `${T} ${Y}`, Y],
            ['themed track beats the base tertiary [(0,2,0) tie, later]', `${T} ${Y}`, `${TER} > ${Y}`],
            ['themed tertiary beats the themed track [(0,3,0) > (0,2,0)]', `${T} ${TER} > ${Y}`, `${T} ${Y}`],
            ['same-element themed tertiary beats the themed track [(0,3,0) > (0,2,0)]', `${T}${TER} > ${X}`, `${T} ${X}`],
            ['themed item beats the base item [(0,2,0) > (0,1,0)]', `${T} ${ITEM}`, ITEM],
            ['themed hover beats the themed item [(0,3,0) > (0,2,0)]', `${T} ${ITEM}:hover`, `${T} ${ITEM}`],
            ['themed dragging beats the themed item [(0,3,0) > (0,2,0)]', `${T} ${DRAG} ${ITEM}`, `${T} ${ITEM}`],
            ['themed dragging beats the base dragging [(0,3,0) > (0,2,0)]', `${T} ${DRAG} ${ITEM}`, `${DRAG} ${ITEM}`],
            ['same-element themed dragging beats the themed item [(0,3,0) > (0,2,0)]', `${T}${DRAG} ${ITEM}`, `${T} ${ITEM}`],
            ['base dragging beats the base item [(0,2,0) > (0,1,0)]', `${DRAG} ${ITEM}`, ITEM],
            // page mode: the host is <body> with modifiers only (never .scrollbar), the track carries --page and the axis.
            ['page mode: secondary beats the base width on a body track [(0,2,0) > (0,1,0)]', `${SEC} > ${Y}`, Y],
            ['page mode: tertiary beats the base track on a body track [(0,2,0) > (0,1,0)]', `${TER} > ${X}`, X],
        ])('%s', (_n, win, lose) => {
            expect(beats(win, lose)).toBe(true);
            expect(beats(lose, win)).toBe(false);
        });
        it('page mode: the host-modifier rules match a body track although body never has .scrollbar', () => {
            document.body.className = 'scrollbar--secondary scrollbar--tertiary';
            document.body.innerHTML = `<div class="scrollbar__wrapper scrollbar__wrapper--y scrollbar__wrapper--page"></div>`;
            const t = document.body.firstElementChild;
            expect(document.body.classList.contains('scrollbar')).toBe(false);
            [`${SEC} > ${Y}`, `${TER} > ${Y}`, Y, `${W}--page`].forEach((sel) => expect(t.matches(sel), sel).toBe(true));
            document.body.className = '';
            document.body.innerHTML = '';
        });
        it('the autohide restore rules beat the autohide hide rule on every state', () => {
            const hide = `[data-scrollbar-autohide] > ${Y}`;
            const restore = all.find((r) => r.includes(':is(') && r.endsWith('opacity: 1'));
            splitTop(head(restore)).forEach((sel) => {
                expect(cmp(specificity(sel), specificity(hide)), sel).toBeGreaterThan(0);
            });
        });
        it('reduced motion (in @media) ties the base transition rules and comes later', () => {
            const rm = all.findIndex((r) => r.startsWith('@media (prefers-reduced-motion: reduce)|'));
            splitTop(head(all[rm])).forEach((sel) => {
                const base = all.findIndex((r) => r.startsWith('|') && splitTop(head(r)).includes(sel) && r.includes('transition:'));
                expect(base, sel).toBeGreaterThanOrEqual(0);
                expect(rm, sel).toBeGreaterThan(base);
                expect(specificity(sel)).toEqual([0, 1, 0]);
            });
        });
    });
    it('does not generate anything from the style field', () => {
        // tertiary rules key on the host modifier (a runtime choice); the theme's own style value emits nothing
        expect(css).not.toContain('data-scrollbar-style');
        expect([...new Set(css.match(/scrollbar--(primary|secondary|tertiary)/g))]).toEqual(['scrollbar--tertiary']);
    });
});

// The cascade resolved on real elements: every rule of a stylesheet whose selector matches the element and declares
// the property competes; the highest specificity wins, a tie goes to the later rule.
const parse = (css) =>
    ruleList(css)
        .filter((r) => r.startsWith('|'))
        .map((r) => {
            const [, h, body] = r.split('|');
            const decls = Object.fromEntries(body.split('; ').filter(Boolean).map((d) => [d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1).trim()]));
            return { sels: splitTop(h), decls };
        });
const matches = (el, sel) => {
    try {
        return el.matches(sel);
    } catch {
        return false; // pseudo-elements and selectors jsdom cannot evaluate
    }
};
function resolveProp(el, prop, list) {
    let best = null;
    list.forEach((r, i) => {
        if (!(prop in r.decls)) return;
        r.sels.filter((s) => matches(el, s)).forEach((s) => {
            const sp = specificity(s);
            if (!best || cmp(sp, best.sp) > 0 || (cmp(sp, best.sp) === 0 && i >= best.i)) best = { sp, i, value: r.decls[prop] };
        });
    });
    return best && best.value;
}
const propsOn = (el, list) => new Set(list.filter((r) => r.sels.some((s) => matches(el, s))).flatMap((r) => Object.keys(r.decls)));

// Builds a host with both tracks; page: the host is <body> (modifiers only) and the tracks carry --page.
function mount({ page = false, classes = '', attrs = {}, htmlAttrs = {} } = {}) {
    Object.entries(htmlAttrs).forEach(([k, v]) => document.documentElement.setAttribute(k, v));
    const track = (a) =>
        `<div class="scrollbar__wrapper scrollbar__wrapper--${a}${page ? ' scrollbar__wrapper--page' : ''}"><div class="scrollbar__item"></div></div>`;
    let host;
    if (page) {
        host = document.body;
        host.className = classes;
        host.innerHTML = track('y') + track('x');
    } else {
        document.body.innerHTML = `<div class="scrollbar ${classes}"><div class="scrollbar__content"></div>${track('y')}${track('x')}</div>`;
        host = document.body.firstElementChild;
    }
    Object.entries(attrs).forEach(([k, v]) => host.setAttribute(k, v));
    const [y, x] = host.querySelectorAll(':scope > .scrollbar__wrapper');
    return { host, y, x, item: y.firstElementChild };
}
const unmount = () => {
    [...document.documentElement.attributes].forEach((a) => a.name.startsWith('data-') && document.documentElement.removeAttribute(a.name));
    document.body.className = '';
    [...document.body.attributes].forEach((a) => a.name !== 'class' && document.body.removeAttribute(a.name));
    document.body.innerHTML = '';
    document.head.innerHTML = '';
};

describe('cascade resolved on real elements (sb.all then sb.themes, literal values, theme paper)', () => {
    const list = parse(compile('@include sb.all; @include sb.themes;'));
    const P = { track: 'rgba(42, 32, 23, 0.08)', rail: 'rgba(42, 32, 23, 0.12)', thumb: 'rgba(42, 32, 23, 0.6)', hover: 'rgba(42, 32, 23, 0.85)' };
    const BASE = { thumb: 'rgba(128, 128, 128, 0.55)', hover: 'rgba(128, 128, 128, 0.8)', rail: 'rgba(128, 128, 128, 0.18)' };
    const v = (el, prop) => resolveProp(el, prop, list);
    afterEach(unmount);

    for (const page of [false, true]) {
        const mode = page ? 'page mode (body host)' : 'container';
        it(`${mode}: primary, secondary and tertiary`, () => {
            let m = mount({ page });
            expect([v(m.y, 'width'), v(m.x, 'height'), v(m.y, 'background')]).toEqual(['8px', '8px', 'transparent']);
            m = mount({ page, classes: 'scrollbar--secondary' });
            expect([v(m.y, 'width'), v(m.x, 'height')]).toEqual(['4px', '4px']);
            m = mount({ page, classes: 'scrollbar--tertiary' });
            expect([v(m.y, 'background'), v(m.x, 'background')]).toEqual([BASE.rail, BASE.rail]);
        });
        it(`${mode}: themes over the base, themed tertiary keeps track-rail, dragging keeps hover`, () => {
            const htmlAttrs = { 'data-scrollbar-theme': 'paper' };
            let m = mount({ page, htmlAttrs });
            expect([v(m.y, 'background'), v(m.item, 'background')]).toEqual([P.track, P.thumb]);
            m = mount({ page, htmlAttrs, classes: 'scrollbar--tertiary' });
            expect([v(m.y, 'background'), v(m.x, 'background')]).toEqual([P.rail, P.rail]);
            m = mount({ page, htmlAttrs, classes: 'scrollbar--is-active' });
            expect([v(m.item, 'background'), v(m.item, 'cursor')]).toEqual([P.hover, 'grabbing']);
            unmount();
            m = mount({ page, classes: 'scrollbar--is-active' });
            expect([v(m.item, 'background'), v(m.item, 'cursor')]).toEqual([BASE.hover, 'grabbing']);
        });
        it(`${mode}: autohide hides and restores on scrolling and dragging`, () => {
            const attrs = { 'data-scrollbar-autohide': 'true' };
            expect(v(mount({ page, attrs }).y, 'opacity')).toBe('0');
            expect(v(mount({ page, attrs, classes: 'scrollbar--is-scrolling' }).y, 'opacity')).toBe('1');
            expect(v(mount({ page, attrs, classes: 'scrollbar--is-active' }).x, 'opacity')).toBe('1');
        });
    }
    it('container: same-element theme attribute with tertiary keeps track-rail', () => {
        const m = mount({ classes: 'scrollbar--tertiary', attrs: { 'data-scrollbar-theme': 'paper' } });
        expect(v(m.y, 'background')).toBe(P.rail);
    });
});

describe('injected base style vs the partial: no shared property, so their order does not matter', () => {
    // 2.0: the injected axis/page rules were (0,2,0) (attribute-keyed), like the partial's wrapper rules. 3.0: both are
    // (0,1,0) and the injected <style> is appended to <head> at runtime, after or before style.css depending on the
    // bundler. The outcome must not depend on that order: the only property both set on the same element is the page
    // z-index, with the same value. Pinned here on container and page tracks, every variant/state/theme combination.
    let restore;
    beforeEach(() => { restore = mockTrackLength(200); });
    afterEach(() => { restore(); unmount(); });
    const injected = () => {
        document.body.innerHTML = '<div id="a" class="scrollbar"><div class="scrollbar__content"></div></div>';
        const el = document.getElementById('a');
        mockLayout(el.querySelector('.scrollbar__content'), { clientHeight: 200, scrollHeight: 1000, clientWidth: 200, scrollWidth: 1000 });
        const sb = new Scrollbar({ element: el, axis: 'both' });
        const css = [...document.head.querySelectorAll('style[data-scrollbar-base], style[data-scrollbar-layout]')].map((s) => s.textContent).join('\n');
        sb.destroy();
        document.body.innerHTML = '';
        expect(css).toContain(':where([data-scrollbar-init])>.scrollbar__wrapper{position:absolute}');
        return css;
    };
    const SHEETS = () => ({
        'style.css': sass.compile('src/scss/style.scss').css,
        'sb.all + sb.themes': compile('@include sb.all; @include sb.themes;'),
    });
    // A live host always carries the init marker; the injected rules are tied to it (a bare track matches none of them).
    const INIT = { 'data-scrollbar-init': '' };
    const CASES = [];
    for (const page of [false, true])
        for (const classes of ['', 'scrollbar--secondary', 'scrollbar--tertiary', 'scrollbar--is-scrolling', 'scrollbar--is-active'])
            for (const theme of [null, 'paper'])
                CASES.push({ page, classes, theme, attrs: { ...INIT, 'data-scrollbar-autohide': 'true', 'data-scrollbar-both': 'true' } });

    it('on every element, the props set by both sheets are only z-index on page tracks, with equal values; every winner is order-independent', () => {
        const inj = parse(injected());
        for (const [name, css] of Object.entries(SHEETS())) {
            const partial = parse(css);
            for (const c of CASES) {
                const m = mount({ page: c.page, classes: c.classes, attrs: c.attrs, htmlAttrs: c.theme ? { 'data-scrollbar-theme': c.theme } : {} });
                for (const el of [m.y, m.x, m.item]) {
                    const label = `${name} ${JSON.stringify(c)} ${el.className}`;
                    const a = propsOn(el, inj);
                    const b = propsOn(el, partial);
                    const shared = [...a].filter((p) => b.has(p));
                    expect(shared, label).toEqual(c.page && el !== m.item ? ['z-index'] : []);
                    shared.forEach((p) => expect(resolveProp(el, p, inj), label).toBe(resolveProp(el, p, partial)));
                    for (const p of new Set([...a, ...b])) {
                        expect(resolveProp(el, p, [...inj, ...partial]), `${label} ${p}`).toBe(resolveProp(el, p, [...partial, ...inj]));
                    }
                }
                unmount();
            }
        }
    });
    it('the 2.0 positioning outcomes hold in the combined sheet, in both orders', () => {
        const inj = parse(injected());
        const partial = parse(SHEETS()['style.css']);
        for (const list of [[...inj, ...partial], [...partial, ...inj]]) {
            let m = mount({ attrs: { ...INIT, 'data-scrollbar-both': 'true' }, classes: 'scrollbar--secondary' });
            expect(resolveProp(m.y, 'position', list)).toBe('absolute');
            expect(resolveProp(m.y, 'bottom', list)).toBe('calc(var(--scrollbar-width,8px) + 4px)');
            expect(resolveProp(m.x, 'right', list)).toBe('calc(var(--scrollbar-width,8px) + 4px)');
            expect(resolveProp(m.y, 'width', list)).toBe('calc(var(--scrollbar-width) / 2)');
            expect(resolveProp(m.item, 'width', list)).toBe('100%');
            unmount();
            m = mount({ page: true, classes: 'scrollbar--tertiary', attrs: INIT });
            expect(resolveProp(m.y, 'position', list)).toBe('fixed');
            expect(resolveProp(m.y, 'z-index', list)).toBe('2147483000');
            expect(resolveProp(m.y, 'bottom', list)).toBe('0');
            expect(resolveProp(m.y, 'background', list)).toBe('var(--scrollbar-track, var(--scrollbar-track-rail, rgba(128, 128, 128, 0.18)))');
            unmount();
        }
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
