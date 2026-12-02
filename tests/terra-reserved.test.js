import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as sass from 'sass';
import Scrollbar from '../src/js/core/Scrollbar.js';
import defaults from '../src/js/core/defaults.js';
import { mockLayout, mockPage, mockTrackLength } from './helpers.js';

// Terra's BEM reserved words (skill terra:component, "Reserved Element Names Only" / "Reserved Modifiers Only").
// Every class the library generates (DOM, JS-injected styles, compiled CSS, defaults) must be built from these.
const RESERVED_ELEMENTS = [
    'hd', 'bd', 'ft', 'wrapper', 'item', 'list-item', 'item-left', 'item-right', 'list-group',
    'title', 'subtitle', 'content', 'date', 'category', 'author',
    'btn', 'link', 'icon', 'badge', 'pill', 'logo',
    'media', 'media-wrapper', 'video', 'artwork',
    'dash', 'overlay', 'loader', 'ft-items', 'bg-items',
];
const RESERVED_MODIFIERS = [
    'is-hidden', 'is-active', 'is-scroll', 'is-loading', 'is-loaded',
    'fade', 'fade-in', 'fade-out', 'slide-in', 'slide-out',
    'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth',
    // form-only (not used by this library, listed so the constant mirrors Terra's list)
    'valid', 'error', 'disabled', 'focused', 'required',
];
const MAX_NESTING = 5;
const BASE = 'c--scrollbar-a';

// Parses `<base>(__element)*(--modifier)?` and returns a list of problems (empty = compliant).
// Names that do not start with the base class are not ours and are ignored.
function checkClasses(names, base = BASE) {
    const problems = [];
    for (const name of new Set(names)) {
        if (!name.startsWith(base)) continue;
        const rest = name.slice(base.length);
        const m = rest.match(/^((?:__[a-z0-9]+(?:-[a-z0-9]+)*)*)(?:--([a-z0-9]+(?:-[a-z0-9]+)*))?$/);
        if (!m) {
            problems.push(`${name}: does not parse as <base>(__element)*(--modifier)?`);
            continue;
        }
        const elements = m[1] ? m[1].slice(2).split('__') : [];
        elements.forEach((e) => {
            if (!RESERVED_ELEMENTS.includes(e)) problems.push(`${name}: element "${e}" is not reserved`);
        });
        if (elements.length > MAX_NESTING) problems.push(`${name}: nesting ${elements.length} > ${MAX_NESTING}`);
        if (m[2] !== undefined && !RESERVED_MODIFIERS.includes(m[2])) problems.push(`${name}: modifier "${m[2]}" is not reserved`);
    }
    return problems;
}

// Class tokens of the base class found in CSS text (selectors); comments are stripped first.
const cssTokens = (css) =>
    [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/\.(c--scrollbar-a[\w-]*)/g)].map((m) => m[1]);
const domTokens = (root = document) => {
    const out = [];
    root.querySelectorAll('*').forEach((n) => n.classList.forEach((c) => out.push(c)));
    document.body.classList.forEach((c) => out.push(c));
    return out;
};
const injectedStyles = () => [...document.head.querySelectorAll('style[data-scrollbar-layout],style[data-scrollbar-base]')].map((n) => n.textContent).join('\n');

const compile = (body) => sass.compileString(`@use 'index' as sb; ${body}`, { loadPaths: ['scss'] }).css;

describe('checkClasses (the guard itself)', () => {
    it('accepts the reserved names, nested elements and ordinal modifiers', () => {
        expect(checkClasses([
            'c--scrollbar-a', 'c--scrollbar-a__content', 'c--scrollbar-a__overlay', 'c--scrollbar-a__overlay__item',
            'c--scrollbar-a--is-active', 'c--scrollbar-a--second', 'c--scrollbar-a__overlay--third', 'other-class',
        ])).toEqual([]);
    });
    it('rejects the 1.x names and any unreserved word', () => {
        const bad = ['c--scrollbar-a__track--y', 'c--scrollbar-a__thumb', 'c--scrollbar-a--is-dragging', 'c--scrollbar-a__overlay--y', 'c--scrollbar-a__overlay__item--page'];
        bad.forEach((b) => expect(checkClasses([b]), b).not.toEqual([]));
        expect(checkClasses(['c--scrollbar-a__track--y'])).toEqual([
            'c--scrollbar-a__track--y: element "track" is not reserved',
            'c--scrollbar-a__track--y: modifier "y" is not reserved',
        ]);
    });
    it('rejects nesting deeper than five and names that do not parse', () => {
        expect(checkClasses(['c--scrollbar-a__item__item__item__item__item'])).toEqual([]);
        expect(checkClasses(['c--scrollbar-a__item__item__item__item__item__item'])).toHaveLength(1);
        expect(checkClasses(['c--scrollbar-a_Foo'])).toHaveLength(1);
    });
});

describe('defaults', () => {
    it('activeClass and draggingClass are reserved (draggingClass is the ordinal modifier --second)', () => {
        expect(checkClasses([defaults.activeClass, defaults.draggingClass])).toEqual([]);
        expect(defaults.activeClass).toBe('c--scrollbar-a--is-active');
        expect(defaults.draggingClass).toBe('c--scrollbar-a--second');
    });
});

describe('compiled CSS', () => {
    const sources = {
        'src/scss/style.scss': () => sass.compile('src/scss/style.scss').css,
        'scss/themes.scss': () => sass.compile('scss/themes.scss').css,
        'sb.all + sb.themes + sb.themes-vars': () => compile('@include sb.all; @include sb.themes; @include sb.themes-vars;'),
        'sb.all($fixed: true)': () => compile('@include sb.all($fixed: true);'),
    };
    Object.entries(sources).forEach(([name, build]) => {
        it(`${name}: every class token is reserved`, () => {
            const tokens = cssTokens(build());
            if (name !== 'scss/themes.scss') expect(tokens.length).toBeGreaterThan(10);
            expect(checkClasses(tokens)).toEqual([]);
        });
    });
    it('the CSS flavor and the partial emit the new part names', () => {
        const tokens = new Set(cssTokens(sources['src/scss/style.scss']()));
        ['c--scrollbar-a__overlay', 'c--scrollbar-a__overlay__item', 'c--scrollbar-a--second', 'c--scrollbar-a--is-active', 'c--scrollbar-a__content']
            .forEach((t) => expect(tokens.has(t), t).toBe(true));
    });
});

describe('generated DOM', () => {
    let restoreTrack;
    const frame = () => {
        document.body.innerHTML = '<div id="a" class="c--scrollbar-a"><div class="c--scrollbar-a__content"></div></div>';
        const el = document.getElementById('a');
        mockLayout(el.firstElementChild, { clientHeight: 200, scrollHeight: 1000, clientWidth: 200, scrollWidth: 1000 });
        return el;
    };
    beforeEach(() => { restoreTrack = mockTrackLength(200); });
    afterEach(() => { restoreTrack(); document.head.innerHTML = ''; document.body.innerHTML = ''; document.body.className = ''; vi.useRealTimers(); });

    it('container mode, both axes: overlays carry the axis as a data attribute and hold the item', () => {
        const el = frame();
        new Scrollbar({ element: el, axis: 'both' });
        const overlays = [...el.querySelectorAll(':scope > .c--scrollbar-a__overlay')];
        expect(overlays.map((o) => o.getAttribute('data-scrollbar-axis')).sort()).toEqual(['x', 'y']);
        overlays.forEach((o) => {
            expect(o.hasAttribute('data-scrollbar-page')).toBe(false);
            expect(o.children).toHaveLength(1);
            expect(o.firstElementChild.className).toBe('c--scrollbar-a__overlay__item');
            expect(o.firstElementChild.getAttribute('aria-hidden')).toBe('true');
        });
        expect(el.querySelector('[class*="__track"], [class*="__thumb"]')).toBeNull();
        expect(checkClasses(domTokens())).toEqual([]);
        expect(checkClasses(cssTokens(injectedStyles()))).toEqual([]);
    });

    it('active and dragging state classes are reserved; dragging adds --second', () => {
        vi.useFakeTimers();
        const el = frame();
        new Scrollbar({ element: el });
        el.firstElementChild.dispatchEvent(new Event('scroll'));
        expect(el.classList.contains('c--scrollbar-a--is-active')).toBe(true);
        el.querySelector('.c--scrollbar-a__overlay__item').dispatchEvent(new MouseEvent('pointerdown', { clientY: 5, bubbles: true, cancelable: true }));
        expect(el.classList.contains('c--scrollbar-a--second')).toBe(true);
        expect(el.classList.contains('c--scrollbar-a--is-dragging')).toBe(false);
        expect(checkClasses(domTokens())).toEqual([]);
        document.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
        expect(el.classList.contains('c--scrollbar-a--second')).toBe(false);
    });

    it('page mode: the overlays live in <body> and also carry data-scrollbar-page', () => {
        const page = mockPage();
        document.body.innerHTML = '';
        try {
            const sb = new Scrollbar({ element: 'body', axis: 'both' });
            const overlays = [...document.body.querySelectorAll(':scope > .c--scrollbar-a__overlay')];
            expect(overlays.map((o) => o.getAttribute('data-scrollbar-axis')).sort()).toEqual(['x', 'y']);
            overlays.forEach((o) => {
                expect(o.hasAttribute('data-scrollbar-page')).toBe(true);
                expect(o.firstElementChild.className).toBe('c--scrollbar-a__overlay__item');
            });
            expect(document.body.querySelector('[class*="__track"], [class*="__thumb"]')).toBeNull();
            expect(checkClasses(domTokens())).toEqual([]);
            sb.destroy();
        } finally {
            page.restore();
        }
    });

    it('css mode: no overlays, only reserved classes', () => {
        const el = frame();
        new Scrollbar({ element: el, mode: 'css' });
        expect(el.querySelector('.c--scrollbar-a__overlay')).toBeNull();
        expect(el.hasAttribute('data-scrollbar-css')).toBe(true);
        expect(checkClasses(domTokens())).toEqual([]);
    });
});
