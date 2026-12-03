import { describe, it, expect } from 'vitest';
import * as sass from 'sass';
import { readFileSync } from 'node:fs';
import { ruleSet, ruleList, renameFromV2 } from './helpers-css.js';

const W = '.scrollbar__wrapper';
const Y = `${W}--y`;
const X = `${W}--x`;
const ITEM = '.scrollbar__item';
// The values the CSS flavor (src/scss/style.scss) feeds the partial: everything goes through custom properties.
const CSS_FLAVOR = `(
    $scrollbar-width: var(--scrollbar-width),
    $scrollbar-radius: var(--scrollbar-radius),
    $scrollbar-thumb: var(--scrollbar-thumb),
    $scrollbar-thumb-hover: var(--scrollbar-thumb-hover),
    $scrollbar-track: var(--scrollbar-track, transparent),
    $scrollbar-track-rail: var(--scrollbar-track, var(--scrollbar-track-rail, rgba(128, 128, 128, 0.18)))
)`;

const build = (body, withArgs = '') =>
    sass.compileString(`@use 'index' as sb${withArgs ? ' with ' + withArgs : ''}; ${body}`, { loadPaths: ['scss'] }).css;
const rules = (body, withArgs) => ruleSet(build(body, withArgs));
const find = (list, selector, ctx = '') => list.filter((r) => r.startsWith(`${ctx}|${selector}|`));

describe('helpers-css', () => {
    it('ruleSet flattens at-rules and sorts; ruleList keeps emission order', () => {
        const css = 'b{y:1;x:2}@media (a){c{z:1}}a{k:1}';
        expect(ruleList(css)).toEqual(['|b|x:2; y:1', '@media (a)|c|z:1', '|a|k:1']);
        expect(ruleSet(css)).toEqual(['@media (a)|c|z:1', '|a|k:1', '|b|x:2; y:1']);
    });
});

describe('base', () => {
    const r = rules('@include sb.base;');
    it('emits wrappers (keyed by axis modifier), page z-index and item rules', () => {
        expect(find(r, Y)).toEqual([`|${Y}|width: 8px`]);
        expect(find(r, X)).toEqual([`|${X}|height: 8px`]);
        expect(find(r, `${W}--page`)).toEqual([`|${W}--page|z-index: 2147483000`]);
        expect(find(r, `${Y}[hidden], ${X}[hidden]`)).toEqual([`|${Y}[hidden], ${X}[hidden]|display: none`]);
        expect(find(r, ITEM)[0]).toContain('cursor: grab');
        expect(find(r, `${ITEM}:hover, .scrollbar--is-active ${ITEM}`)).toHaveLength(1);
        expect(find(r, `.scrollbar--is-active ${ITEM}`)).toEqual([`|.scrollbar--is-active ${ITEM}|cursor: grabbing`]);
    });
    it('does not emit :root, layout or native-bar hiding', () => {
        expect(r.some((x) => x.includes(':root'))).toBe(false);
        expect(r.some((x) => /\|\.scrollbar\|/.test(x) || x.includes('scrollbar-width:'))).toBe(false);
    });
});

describe('secondary', () => {
    it('halves a plain length, keyed on the host modifier (page-mode safe: no .scrollbar required on the host)', () => {
        const r = rules('@include sb.secondary;');
        expect(r).toContain(`|.scrollbar--secondary > ${Y}|width: 4px`);
        expect(r).toContain(`|.scrollbar--secondary > ${X}|height: 4px`);
    });
    it('keeps calc() for a var() width', () => {
        const r = rules('@include sb.secondary;', '($scrollbar-width: var(--scrollbar-width))');
        expect(r).toContain(`|.scrollbar--secondary > ${Y}|width: calc(var(--scrollbar-width) / 2)`);
        expect(r).toContain(`|.scrollbar--secondary > ${X}|height: calc(var(--scrollbar-width) / 2)`);
    });
    it('drops the modifier key when fixed', () => {
        const r = rules('@include sb.secondary($fixed: true);');
        expect(r).toEqual([`|${X}|height: 4px`, `|${Y}|width: 4px`]);
    });
});

describe('tertiary', () => {
    it('uses $scrollbar-track-rail, keyed or fixed', () => {
        expect(rules('@include sb.tertiary;')).toContain(
            `|.scrollbar--tertiary > ${Y}, .scrollbar--tertiary > ${X}|background: rgba(128, 128, 128, 0.18)`,
        );
        expect(rules('@include sb.tertiary($fixed: true);', '($scrollbar-track-rail: #123)')).toEqual([`|${Y}, ${X}|background: #123`]);
    });
});

describe('autohide', () => {
    it('hides wrappers and restores them on state, the 2.0.0 selectors renamed', () => {
        const r = rules('@include sb.autohide;');
        expect(r).toContain(`|[data-scrollbar-autohide] > ${Y}, [data-scrollbar-autohide] > ${X}|opacity: 0`);
        expect(r).toContain(
            `|[data-scrollbar-autohide]:is(.scrollbar--is-scrolling, .scrollbar--is-active) > :is(${Y}, ${X}), ` +
                `[data-scrollbar-autohide] > :is(${Y}, ${X}):hover, ` +
                `.scrollbar[data-scrollbar-autohide]:hover > :is(${Y}, ${X})|opacity: 1`,
        );
    });
});

describe('reduced-motion', () => {
    it('disables transitions inside the media query', () => {
        const r = rules('@include sb.reduced-motion;');
        expect(r).toEqual([`@media (prefers-reduced-motion: reduce)|${Y}, ${X}, ${ITEM}|transition: none`]);
    });
});

describe('css-mode', () => {
    const r = rules('@include sb.css-mode;');
    it('emits scrollbar-color', () => {
        expect(r.some((x) => x.startsWith('|.scrollbar[data-scrollbar-css] .scrollbar__content, html[data-scrollbar-css]') && x.includes('scrollbar-color: rgba(128, 128, 128, 0.55) transparent'))).toBe(true);
    });
    it('emits the webkit fallback under @supports not', () => {
        const ctx = '@supports not (scrollbar-color: auto)';
        const fb = r.filter((x) => x.startsWith(ctx + '|'));
        expect(fb).toHaveLength(3);
        expect(fb.some((x) => x.includes('::-webkit-scrollbar-thumb|') && x.includes('border-radius: 999px'))).toBe(true);
    });
});

describe('config overrides ($scrollbar-* variables)', () => {
    it('changes values', () => {
        const r = rules('@include sb.base; @include sb.secondary;', '($scrollbar-thumb: #111, $scrollbar-width: 6px, $scrollbar-radius: 3px)');
        expect(r).toContain(`|${Y}|width: 6px`);
        expect(r).toContain(`|.scrollbar--secondary > ${Y}|width: 3px`);
        expect(r.some((x) => x.startsWith(`|${ITEM}|`) && x.includes('background: #111') && x.includes('border-radius: 3px'))).toBe(true);
    });
    it('track and thumb-hover', () => {
        const r = rules('@include sb.base;', '($scrollbar-track: #222, $scrollbar-thumb-hover: #333)');
        expect(r.some((x) => x.startsWith(`|${Y}, ${X}|`) && x.includes('background: #222'))).toBe(true);
        expect(r).toContain(`|${ITEM}:hover, .scrollbar--is-active ${ITEM}|background: #333`);
    });
    it('the variables are readable through the module', () => {
        const css = build('.x { w: sb.$scrollbar-width; r: sb.$scrollbar-radius; t: sb.$scrollbar-track; tr: sb.$scrollbar-track-rail; }');
        expect(css).toContain('w: 8px');
        expect(css).toContain('r: 999px');
        expect(css).toContain('t: transparent');
        expect(css).toContain('tr: rgba(128, 128, 128, 0.18)');
    });
    it.each(['$base-class: x', '$width: 6px', '$thumb: #111', '$thumb-hover: #111', '$radius: 2px', '$track: #111', '$track-rail: #111', '$theme: neon'])(
        'the 2.0 variable is gone (%s is an error)',
        (arg) => {
            expect(() => build('@include sb.base;', `(${arg})`)).toThrow();
        },
    );
});

describe('mixin names', () => {
    it('sb.secondary and sb.tertiary exist; sb.thin and sb.rail do not', () => {
        expect(build('@include sb.secondary;').length).toBeGreaterThan(0);
        expect(build('@include sb.tertiary;').length).toBeGreaterThan(0);
        expect(() => build('@include sb.thin;')).toThrow();
        expect(() => build('@include sb.rail;')).toThrow();
    });
    it('$base-class is not a module variable', () => {
        expect(() => build('.x { b: sb.$base-class; }')).toThrow();
    });
});

describe('parity with the 2.0.0 fixture (renamed) and the 3.0.0 fixture', () => {
    // all() == the :root-free rules of the fixtures. The 2.0.0 fixture goes through the rename mapping.
    const strip = (css) => ruleList(css).filter((x) => !x.includes(':root'));
    const actual = ruleList(build('@include sb.all;', CSS_FLAVOR));
    const v2 = strip(renameFromV2(readFileSync('tests/fixtures/style-2.0.0.css', 'utf8')));
    it('all() reproduces the renamed 2.0.0 rules (same set)', () => {
        expect([...actual].sort()).toEqual([...v2].sort());
    });
    it('all() keeps the 2.0.0 cascade order', () => {
        expect(actual).toEqual(v2);
    });
    it('all() equals the 3.0.0 fixture rules, set and order', () => {
        expect(actual).toEqual(strip(readFileSync('tests/fixtures/style-3.0.0.css', 'utf8')));
    });
});

describe('no 2.0 name on any mixin', () => {
    const MIXINS = ['base', 'secondary', 'tertiary', 'autohide', 'reduced-motion', 'css-mode', 'all', 'themes', 'themes-vars'];
    for (const m of MIXINS) {
        it(`sb.${m} emits only 3.0 names`, () => {
            const css = build(`@include sb.${m};`);
            expect(css.length, `sb.${m} emits something`).toBeGreaterThan(0);
            expect(css).not.toMatch(/c--scrollbar-a|__overlay|data-scrollbar-(axis|page|style)|--second\b/);
            if (m !== 'themes-vars') expect(css, `sb.${m} uses the block`).toContain('.scrollbar');
        });
    }
});
