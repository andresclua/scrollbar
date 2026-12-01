import { describe, it, expect } from 'vitest';
import * as sass from 'sass';
import { readFileSync } from 'node:fs';
import { ruleSet, ruleList } from './helpers-css.js';

const B = '.c--scrollbar-a';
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
    it('emits tracks, page z-index and thumb rules', () => {
        expect(find(r, `${B}__track--y`)).toEqual([`|${B}__track--y|width: 8px`]);
        expect(find(r, `${B}__track--x`)).toEqual([`|${B}__track--x|height: 8px`]);
        expect(find(r, `${B}__track--page`)).toEqual([`|${B}__track--page|z-index: 2147483000`]);
        expect(find(r, `${B}__thumb`)[0]).toContain('cursor: grab');
        expect(find(r, `${B}__thumb:hover, ${B}--is-dragging ${B}__thumb`)).toHaveLength(1);
        expect(find(r, `${B}--is-dragging ${B}__thumb`)).toEqual([`|${B}--is-dragging ${B}__thumb|cursor: grabbing`]);
    });
    it('does not emit :root, layout or native-bar hiding', () => {
        expect(r.some((x) => x.includes(':root'))).toBe(false);
    });
});

describe('thin', () => {
    it('halves a plain length', () => {
        const r = rules('@include sb.thin;');
        expect(r).toContain(`|[data-scrollbar-style=thin] > ${B}__track--y|width: 4px`);
        expect(r).toContain(`|[data-scrollbar-style=thin] > ${B}__track--x|height: 4px`);
    });
    it('keeps calc() for a var() width', () => {
        const r = rules('@include sb.thin;', '($width: var(--scrollbar-width))');
        expect(r).toContain(`|[data-scrollbar-style=thin] > ${B}__track--y|width: calc(var(--scrollbar-width) / 2)`);
        expect(r).toContain(`|[data-scrollbar-style=thin] > ${B}__track--x|height: calc(var(--scrollbar-width) / 2)`);
    });
    it('drops the attribute key when fixed', () => {
        const r = rules('@include sb.thin($fixed: true);');
        expect(r).toEqual([`|${B}__track--x|height: 4px`, `|${B}__track--y|width: 4px`]);
    });
});

describe('rail', () => {
    it('uses $track-rail, keyed or fixed', () => {
        const css = '@include sb.rail;';
        expect(rules(css)).toContain(
            `|[data-scrollbar-style=rail] > ${B}__track--y, [data-scrollbar-style=rail] > ${B}__track--x|background: rgba(128, 128, 128, 0.18)`,
        );
        expect(rules('@include sb.rail($fixed: true);', '($track-rail: #123)')).toEqual([
            `|${B}__track--y, ${B}__track--x|background: #123`,
        ]);
    });
});

describe('autohide', () => {
    it('hides tracks and restores them on state, same selectors as 1.0.0', () => {
        const r = rules('@include sb.autohide;');
        expect(r).toContain(`|[data-scrollbar-autohide] > ${B}__track--y, [data-scrollbar-autohide] > ${B}__track--x|opacity: 0`);
        expect(r).toContain(
            `|[data-scrollbar-autohide]:is(${B}--is-active, ${B}--is-dragging) > :is(${B}__track--y, ${B}__track--x), ` +
                `[data-scrollbar-autohide] > :is(${B}__track--y, ${B}__track--x):hover, ` +
                `${B}[data-scrollbar-autohide]:hover > :is(${B}__track--y, ${B}__track--x)|opacity: 1`,
        );
    });
});

describe('reduced-motion', () => {
    it('disables transitions inside the media query', () => {
        const r = rules('@include sb.reduced-motion;');
        expect(r).toEqual([`@media (prefers-reduced-motion: reduce)|${B}__track--y, ${B}__track--x, ${B}__thumb|transition: none`]);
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
        expect(r).toContain('|.x-sb__track--y|width: 6px');
        expect(r).toContain('|[data-scrollbar-style=thin] > .x-sb__track--y|width: 3px');
        expect(r.some((x) => x.startsWith('|.x-sb__thumb|') && x.includes('background: #111'))).toBe(true);
        expect(r.some((x) => x.includes('c--scrollbar-a'))).toBe(false);
    });
});

describe('parity with the 1.0.0 fixture', () => {
    const fixture = readFileSync('tests/fixtures/style-1.0.0.css', 'utf8');
    const expected = ruleList(fixture).filter((x) => !x.includes(':root'));
    const actual = ruleList(build('@include sb.all;', CSS_FLAVOR));
    it('all() reproduces the fixture rules (same set)', () => {
        expect(ruleSet(build('@include sb.all;', CSS_FLAVOR))).toEqual([...expected].sort());
    });
    it('all() keeps the fixture cascade order', () => {
        expect(actual).toEqual(expected);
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
