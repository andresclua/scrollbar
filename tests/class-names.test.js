import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as sass from 'sass';
import { readFileSync } from 'node:fs';
import Scrollbar from '../src/js/core/Scrollbar.js';
import { mockLayout, mockPage, mockTrackLength } from './helpers.js';

// The only class names the library may generate or toggle.
const CLASS_NAMES = new Set([
    'scrollbar',
    'scrollbar__content',
    'scrollbar__wrapper',
    'scrollbar__wrapper--y',
    'scrollbar__wrapper--x',
    'scrollbar__wrapper--page',
    'scrollbar__item',
    'scrollbar--is-scrolling',
    'scrollbar--is-active',
    'scrollbar--secondary',
    'scrollbar--tertiary',
]);

let restore;
const make = () => {
    document.body.innerHTML = '<div id="a" class="scrollbar"><div class="scrollbar__content"></div></div>';
    const el = document.getElementById('a');
    const sc = el.querySelector('.scrollbar__content');
    mockLayout(sc, { clientHeight: 200, scrollHeight: 1000, clientWidth: 200, scrollWidth: 1000 });
    return { el, sc };
};
const ptr = (target, type, o = {}) => target.dispatchEvent(new MouseEvent(type, { bubbles: true, ...o }));
const tokens = (root) => {
    const out = new Set();
    [root, ...root.querySelectorAll('*')].forEach((n) => n.classList.forEach((c) => out.add(c)));
    return [...out];
};
const expectAllowed = (list) => {
    list.forEach((c) => {
        expect(CLASS_NAMES.has(c), `unexpected class ${c}`).toBe(true);
        expect(c.startsWith('c--'), c).toBe(false);
    });
};

beforeEach(() => { restore = mockTrackLength(200); vi.useFakeTimers(); });
afterEach(() => {
    vi.useRealTimers();
    restore();
    document.head.innerHTML = '';
    document.body.innerHTML = '';
    document.body.className = '';
    document.body.removeAttribute('data-scrollbar-init');
});

describe('generated class names', () => {
    it('container mode generates only allowed names', () => {
        const { el, sc } = make();
        new Scrollbar({ element: el, axis: 'both', style: 'secondary' });
        sc.dispatchEvent(new Event('scroll'));
        ptr(el.querySelector('.scrollbar__wrapper--y .scrollbar__item'), 'pointerdown', { clientY: 5 });
        const found = tokens(el);
        expectAllowed(found);
        ['scrollbar', 'scrollbar__content', 'scrollbar__wrapper', 'scrollbar__wrapper--y', 'scrollbar__wrapper--x',
            'scrollbar__item', 'scrollbar--is-scrolling', 'scrollbar--is-active', 'scrollbar--secondary'].forEach((c) =>
            expect(found).toContain(c));
        expect(found).not.toContain('scrollbar__wrapper--page');
    });
    it('page mode generates only allowed names and never gives body the block class', () => {
        const page = mockPage();
        document.body.innerHTML = '';
        new Scrollbar({ element: document.body, axis: 'both', style: 'tertiary' });
        window.dispatchEvent(new Event('scroll'));
        const found = tokens(document.body);
        expectAllowed(found);
        expect(document.body.classList.contains('scrollbar')).toBe(false);
        expect(document.body.classList.contains('scrollbar--tertiary')).toBe(true);
        const tracks = document.body.querySelectorAll(':scope > .scrollbar__wrapper--page');
        expect(tracks).toHaveLength(2);
        page.restore();
    });
    it('css mode generates only allowed names', () => {
        const { el } = make();
        new Scrollbar({ element: el, mode: 'css', style: 'tertiary' });
        const found = tokens(el);
        expectAllowed(found);
        expect(el.querySelector('.scrollbar__wrapper')).toBeNull();
    });
});

describe('style maps to modifiers', () => {
    it('primary has none, secondary and tertiary have theirs, update swaps', () => {
        const { el } = make();
        const sb = new Scrollbar({ element: el, style: 'primary' });
        const variant = () => ['scrollbar--secondary', 'scrollbar--tertiary'].filter((c) => el.classList.contains(c));
        expect(variant()).toEqual([]);
        sb.update({ style: 'secondary' });
        expect(variant()).toEqual(['scrollbar--secondary']);
        sb.update({ style: 'tertiary' });
        expect(variant()).toEqual(['scrollbar--tertiary']);
        sb.update({ style: 'primary' });
        expect(variant()).toEqual([]);
    });
    it('css mode: secondary is thin, the others auto', () => {
        const { el, sc } = make();
        const sb = new Scrollbar({ element: el, mode: 'css', style: 'secondary' });
        expect(sc.style.scrollbarWidth).toBe('thin');
        sb.update({ style: 'tertiary' });
        expect(sc.style.scrollbarWidth).toBe('auto');
        sb.update({ style: 'primary' });
        expect(sc.style.scrollbarWidth).toBe('auto');
    });
});

describe('states', () => {
    it('is-scrolling while scrolling, removed after autoHideDelay', () => {
        const { el, sc } = make();
        new Scrollbar({ element: el, autoHideDelay: 500 });
        sc.dispatchEvent(new Event('scroll'));
        expect(el.classList.contains('scrollbar--is-scrolling')).toBe(true);
        vi.advanceTimersByTime(499);
        expect(el.classList.contains('scrollbar--is-scrolling')).toBe(true);
        vi.advanceTimersByTime(1);
        expect(el.classList.contains('scrollbar--is-scrolling')).toBe(false);
    });
    it('is-active while dragging the item, removed on pointerup', () => {
        const { el } = make();
        new Scrollbar({ element: el });
        ptr(el.querySelector('.scrollbar__item'), 'pointerdown', { clientY: 5 });
        expect(el.classList.contains('scrollbar--is-active')).toBe(true);
        expect(el.classList.contains('scrollbar--is-scrolling')).toBe(false);
        ptr(document, 'pointerup');
        expect(el.classList.contains('scrollbar--is-active')).toBe(false);
    });
});

describe('marker lifecycle', () => {
    it('data-scrollbar-init follows the instance; markup classes stay', () => {
        const { el } = make();
        const sb = new Scrollbar({ element: el, style: 'secondary' });
        expect(el.hasAttribute('data-scrollbar-init')).toBe(true);
        sb.disable();
        expect(el.hasAttribute('data-scrollbar-init')).toBe(false);
        expect(el.classList.contains('scrollbar--secondary')).toBe(false);
        sb.enable();
        expect(el.hasAttribute('data-scrollbar-init')).toBe(true);
        expect(el.classList.contains('scrollbar--secondary')).toBe(true);
        sb.destroy();
        expect(el.hasAttribute('data-scrollbar-init')).toBe(false);
        expect(tokens(el).filter((c) => c !== 'scrollbar' && c !== 'scrollbar__content')).toEqual([]);
        expect(el.classList.contains('scrollbar')).toBe(true);
        expect(el.querySelector('.scrollbar__content')).not.toBeNull();
    });
    it('the old style attribute is gone', () => {
        const { el } = make();
        new Scrollbar({ element: el });
        expect(el.hasAttribute('data-scrollbar-style')).toBe(false);
        expect(el.querySelector('[data-scrollbar-axis],[data-scrollbar-page]')).toBeNull();
    });
});

describe('removed options and errors', () => {
    it('rejects removed options silently', () => {
        const { el } = make();
        new Scrollbar({ element: el, baseClass: 'x', activeClass: 'a', draggingClass: 'd' });
        expectAllowed(tokens(el));
        expect(document.head.querySelector('style[data-scrollbar-base]').getAttribute('data-scrollbar-base')).toBe('scrollbar');
    });
    it('missing content throws', () => {
        document.body.innerHTML = '<div id="a" class="scrollbar"></div>';
        expect(() => new Scrollbar({ element: '#a' })).toThrow('Scrollbar: missing .scrollbar__content');
    });
});

describe('compiled and injected CSS', () => {
    // Every class token of a stylesheet (".name" not starting with a digit, so 0.55 or 0.2s never match).
    const classTokens = (css) => [...new Set([...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map((m) => m[1]))];
    it('compiled CSS uses only allowed names', () => {
        const sources = {
            'src/scss/style.scss': sass.compile('src/scss/style.scss').css,
            'scss/themes.scss': sass.compile('scss/themes.scss').css,
            'sb.all + sb.themes + sb.themes-vars': sass.compileString(
                "@use 'index' as sb; @include sb.all; @include sb.themes; @include sb.themes-vars;",
                { loadPaths: ['scss'] },
            ).css,
            'dist/style.css': readFileSync('dist/style.css', 'utf8'),
            'dist/themes.css': readFileSync('dist/themes.css', 'utf8'),
        };
        for (const [name, css] of Object.entries(sources)) {
            const found = classTokens(css);
            found.forEach((c) => {
                expect(CLASS_NAMES.has(c), `${name}: unexpected class ${c}`).toBe(true);
                expect(c.startsWith('c--'), `${name}: ${c}`).toBe(false);
            });
            expect(css, name).not.toMatch(/data-scrollbar-(axis|page|style)\b/);
        }
        const partial = classTokens(sources['sb.all + sb.themes + sb.themes-vars']);
        ['scrollbar', 'scrollbar__content', 'scrollbar__wrapper--y', 'scrollbar__wrapper--x', 'scrollbar__wrapper--page', 'scrollbar__item',
            'scrollbar--is-scrolling', 'scrollbar--is-active', 'scrollbar--secondary', 'scrollbar--tertiary'].forEach((c) =>
            expect(partial, c).toContain(c));
    });
    it('injected styles use only allowed names', () => {
        const { el } = make();
        new Scrollbar({ element: el, axis: 'both' });
        const css = [...document.head.querySelectorAll('style')].map((s) => s.textContent).join('\n');
        expect(css.length).toBeGreaterThan(0);
        expectAllowed(classTokens(css));
    });
});
