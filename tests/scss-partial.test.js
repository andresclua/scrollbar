import { describe, it, expect } from 'vitest';
import * as sass from 'sass';
import { readFileSync } from 'node:fs';
import { ruleSet, ruleList, renameFromV1 } from './helpers-css.js';

const B = '.c--scrollbar-a';
const OV = `${B}__overlay`;
const Y = "[data-scrollbar-axis=y]";
const X = "[data-scrollbar-axis=x]";
// The values the CSS flavor (src/scss/style.scss) feeds the partial: everything goes through custom properties.
const CSS_FLAVOR = `(
    $width: var(--scrollbar-width),
    $radius: var(--scrollbar-radius),
    $thumb: var(--scrollbar-thumb),
    $thumb-hover: var(--scrollbar-thumb-hover),
    $track: var(--scrollbar-track, transparent),
    $track-rail: var(--scrollbar-track, var(--scrollbar-track-rail, rgba(128, 128, 128, 0.18)))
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
    it('emits overlays (keyed by axis), page z-index and item rules', () => {
        expect(find(r, `${OV}${Y}`)).toEqual([`|${OV}${Y}|width: 8px`]);
        expect(find(r, `${OV}${X}`)).toEqual([`|${OV}${X}|height: 8px`]);
        expect(find(r, `${OV}[data-scrollbar-page]`)).toEqual([`|${OV}[data-scrollbar-page]|z-index: 2147483000`]);
        expect(find(r, `${OV}__item`)[0]).toContain('cursor: grab');
        expect(find(r, `${OV}__item:hover, ${B}--second ${OV}__item`)).toHaveLength(1);
        expect(find(r, `${B}--second ${OV}__item`)).toEqual([`|${B}--second ${OV}__item|cursor: grabbing`]);
    });
    it('does not emit :root, layout or native-bar hiding', () => {
        expect(r.some((x) => x.includes(':root'))).toBe(false);
    });
});

describe('thin', () => {
    it('halves a plain length', () => {
        const r = rules('@include sb.thin;');
        expect(r).toContain(`|[data-scrollbar-style=thin] > ${OV}${Y}|width: 4px`);
        expect(r).toContain(`|[data-scrollbar-style=thin] > ${OV}${X}|height: 4px`);
    });
    it('keeps calc() for a var() width', () => {
        const r = rules('@include sb.thin;', '($width: var(--scrollbar-width))');
        expect(r).toContain(`|[data-scrollbar-style=thin] > ${OV}${Y}|width: calc(var(--scrollbar-width) / 2)`);
        expect(r).toContain(`|[data-scrollbar-style=thin] > ${OV}${X}|height: calc(var(--scrollbar-width) / 2)`);
    });
    it('drops the attribute key when fixed', () => {
        const r = rules('@include sb.thin($fixed: true);');
        expect(r).toEqual([`|${OV}${X}|height: 4px`, `|${OV}${Y}|width: 4px`]);
    });
});

describe('rail', () => {
    it('uses $track-rail, keyed or fixed', () => {
        const css = '@include sb.rail;';
        expect(rules(css)).toContain(
            `|[data-scrollbar-style=rail] > ${OV}${Y}, [data-scrollbar-style=rail] > ${OV}${X}|background: rgba(128, 128, 128, 0.18)`,
        );
        expect(rules('@include sb.rail($fixed: true);', '($track-rail: #123)')).toEqual([
            `|${OV}${Y}, ${OV}${X}|background: #123`,
        ]);
    });
});

describe('autohide', () => {
    it('hides overlays and restores them on state, the 1.0.0 selectors renamed', () => {
        const r = rules('@include sb.autohide;');
        expect(r).toContain(`|[data-scrollbar-autohide] > ${OV}${Y}, [data-scrollbar-autohide] > ${OV}${X}|opacity: 0`);
        expect(r).toContain(
            `|[data-scrollbar-autohide]:is(${B}--is-active, ${B}--second) > :is(${OV}${Y}, ${OV}${X}), ` +
                `[data-scrollbar-autohide] > :is(${OV}${Y}, ${OV}${X}):hover, ` +
                `${B}[data-scrollbar-autohide]:hover > :is(${OV}${Y}, ${OV}${X})|opacity: 1`,
        );
    });
});

describe('reduced-motion', () => {
    it('disables transitions inside the media query', () => {
        const r = rules('@include sb.reduced-motion;');
        expect(r).toEqual([`@media (prefers-reduced-motion: reduce)|${OV}${Y}, ${OV}${X}, ${OV}__item|transition: none`]);
    });
});

describe('css-mode', () => {
    const r = rules('@include sb.css-mode;');
    it('emits scrollbar-color', () => {
        expect(r.some((x) => x.startsWith('|') && x.includes('html[data-scrollbar-css]') && x.includes('scrollbar-color: rgba(128, 128, 128, 0.55) transparent'))).toBe(true);
    });
    it('emits the webkit fallback under @supports not', () => {
        const ctx = '@supports not (scrollbar-color: auto)';
        const fb = r.filter((x) => x.startsWith(ctx + '|'));
        expect(fb).toHaveLength(3);
        expect(fb.some((x) => x.includes('::-webkit-scrollbar-thumb|') && x.includes('border-radius: 999px'))).toBe(true);
    });
});

describe('config overrides', () => {
    it('changes values and selector prefix', () => {
        const r = rules('@include sb.base; @include sb.thin;', "($thumb: #111, $width: 6px, $base-class: 'x-sb')");
        expect(r).toContain(`|.x-sb__overlay${Y}|width: 6px`);
        expect(r).toContain(`|[data-scrollbar-style=thin] > .x-sb__overlay${Y}|width: 3px`);
        expect(r.some((x) => x.startsWith('|.x-sb__overlay__item|') && x.includes('background: #111'))).toBe(true);
        expect(r.some((x) => x.includes('c--scrollbar-a'))).toBe(false);
    });
});

describe('parity with the 1.0.0 fixture (renamed) and the 2.0.0 fixture', () => {
    // all() == the :root-free rules of the fixtures. The 1.0.0 fixture goes through the rename mapping.
    const strip = (css) => ruleList(css).filter((x) => !x.includes(':root'));
    const actual = ruleList(build('@include sb.all;', CSS_FLAVOR));
    const v1 = strip(renameFromV1(readFileSync('tests/fixtures/style-1.0.0.css', 'utf8')));
    const v2 = strip(readFileSync('tests/fixtures/style-2.0.0.css', 'utf8'));
    it('all() reproduces the renamed 1.0.0 rules (same set)', () => {
        expect([...actual].sort()).toEqual([...v1].sort());
    });
    it('all() keeps the 1.0.0 cascade order', () => {
        expect(actual).toEqual(v1);
    });
    it('all() equals the 2.0.0 fixture rules, set and order', () => {
        expect(actual).toEqual(v2);
    });
});

describe('$base-class override on every mixin', () => {
    const MIXINS = ['base', 'thin', 'rail', 'autohide', 'reduced-motion', 'css-mode', 'all', 'themes', 'themes-vars'];
    for (const m of MIXINS) {
        it(`sb.${m} leaves no stray default class`, () => {
            const css = build(`@include sb.${m};`, "($base-class: 'x-sb')");
            expect(css.length, `sb.${m} emits something`).toBeGreaterThan(0);
            expect(css).not.toContain('c--scrollbar-a');
            if (m !== 'themes-vars') expect(css, `sb.${m} uses the override`).toContain('.x-sb');
        });
    }
});
