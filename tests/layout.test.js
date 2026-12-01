import { describe, it, expect, afterEach, vi } from 'vitest';
import Scrollbar from '../src/js/core/Scrollbar.js';
import { mockLayout, mockPage } from './helpers.js';

const make = (cls = 'c--scrollbar-a', id = 'a') => {
    document.body.innerHTML = `<div id="${id}" class="${cls}"><div class="${cls}__content"></div></div>`;
    const el = document.getElementById(id);
    mockLayout(el.firstElementChild, { clientHeight: 200, scrollHeight: 1000 });
    return el;
};
const layout = (k) => document.head.querySelectorAll(`style[data-scrollbar-layout${k ? `="${k}"` : ''}]`);
const coarse = () => { window.matchMedia = vi.fn(() => ({ matches: true })); };

afterEach(() => {
    document.head.innerHTML = '';
    delete window.matchMedia;
    vi.restoreAllMocks();
});

describe('layout style', () => {
    it('is injected for an inert touch instance, layout rules only', () => {
        coarse();
        const sb = new Scrollbar({ element: make() });
        expect(sb.active).toBe(false);
        const css = layout('c--scrollbar-a')[0].textContent.replace(/\s/g, '');
        expect(css).toContain(':where(.c--scrollbar-a){position:relative;overflow:hidden;');
        expect(css).toMatch(/:where\(\.c--scrollbar-a__content\)\{[^}]*overflow:auto/);
        expect(css).not.toContain('scrollbar-width');
        expect(css).not.toContain('::-webkit-scrollbar');
        expect(document.head.querySelector('style[data-scrollbar-base]')).toBeNull();
        expect(document.head.querySelector('style[data-scrollbar-page]')).toBeNull();
    });
    it('active instance gets both styles', () => {
        new Scrollbar({ element: make() });
        expect(layout().length).toBe(1);
        expect(document.head.querySelectorAll('style[data-scrollbar-base]').length).toBe(1);
    });
    it('is not duplicated across instances of the same baseClass', () => {
        coarse();
        new Scrollbar({ element: make() });
        new Scrollbar({ element: make() });
        delete window.matchMedia;
        new Scrollbar({ element: make() });
        expect(layout('c--scrollbar-a').length).toBe(1);
    });
    it('a custom baseClass gets its own layout style', () => {
        new Scrollbar({ element: make() });
        new Scrollbar({ element: make('x', 'c'), baseClass: 'x' });
        expect(layout().length).toBe(2);
        const css = layout('x')[0].textContent;
        expect(css).toContain(':where(.x){');
        expect(css).toContain(':where(.x__content){');
    });
    it('page mode injects no layout style', () => {
        const p = mockPage();
        new Scrollbar({ element: 'body' });
        coarse();
        new Scrollbar({ element: 'html' });
        expect(layout().length).toBe(0);
        p.restore();
    });
    it('destroyed container stays natively scrollable and unclipped', () => {
        const el = make();
        const sb = new Scrollbar({ element: el });
        sb.destroy();
        expect(el.hasAttribute('data-scrollbar-disabled')).toBe(true);
        const hide = document.head.querySelector('style[data-scrollbar-base]').textContent;
        const sel = /(?:^|\})([^{}]+)\{scrollbar-width:none\}/.exec(hide)[1];
        expect(el.firstElementChild.matches(sel)).toBe(false);
        expect(layout('c--scrollbar-a')[0].textContent).toMatch(/__content\)\{[^}]*overflow:auto/);
    });
    it('has zero specificity so developer rules on the same classes win', () => {
        new Scrollbar({ element: make() });
        const css = layout('c--scrollbar-a')[0].textContent;
        // every selector of the layout style is wrapped in :where()
        css.match(/[^{}]+(?=\{)/g).forEach((sel) => expect(sel.startsWith(':where(')).toBe(true));
    });
    it('lets a max-height container scroll: flex column with a shrinkable content', () => {
        new Scrollbar({ element: make() });
        const css = layout('c--scrollbar-a')[0].textContent;
        const rule = (sel) => new RegExp(`${sel.replace(/[().]/g, '\\$&')}\\{([^}]*)\\}`).exec(css)[1];
        const box = rule(':where(.c--scrollbar-a)');
        expect(box).toContain('display:flex');
        expect(box).toContain('flex-direction:column');
        const inner = rule(':where(.c--scrollbar-a__content)');
        expect(inner).toContain('flex:1 1 auto');
        expect(inner).toContain('min-height:0');
    });
});
