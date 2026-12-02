import { describe, it, expect, afterEach, vi } from 'vitest';
import Scrollbar from '../src/js/core/Scrollbar.js';
import { mockLayout } from './helpers.js';

const make = () => {
    document.body.innerHTML =
        '<div id="a" class="c--scrollbar-a"><div class="c--scrollbar-a__content"></div></div>';
    const el = document.getElementById('a');
    const sc = el.querySelector('.c--scrollbar-a__content');
    mockLayout(sc, { clientHeight: 200, scrollHeight: 1000 });
    return { el, sc };
};
const tracks = (el) => el.querySelectorAll('[data-scrollbar-axis]').length;

afterEach(() => {
    document.head.innerHTML = '';
    delete window.matchMedia;
    vi.restoreAllMocks();
});

describe('css mode', () => {
    it('creates no tracks and applies scrollbar-width thin', () => {
        const { el, sc } = make();
        const sb = new Scrollbar({ element: el, mode: 'css', style: 'thin' });
        expect(tracks(el)).toBe(0);
        expect(sc.style.scrollbarWidth).toBe('thin');
        expect(sb.active).toBe(true);
    });
    it('uses auto width for non-thin styles and sets no inline color when both null', () => {
        const { el, sc } = make();
        new Scrollbar({ element: el, mode: 'css' });
        expect(sc.style.scrollbarWidth).toBe('auto');
        expect(sc.style.scrollbarColor).toBe('');
    });
    it('fills the missing color with a CSS variable when only thumbColor is given', () => {
        const { el, sc } = make();
        new Scrollbar({ element: el, mode: 'css', thumbColor: 'red' });
        expect(sc.style.scrollbarColor.startsWith('red')).toBe(true);
        expect(sc.style.scrollbarColor).toContain('--scrollbar-track');
    });
    it('applies thumbColor and trackColor', () => {
        const { el, sc } = make();
        new Scrollbar({ element: el, mode: 'css', thumbColor: 'red', trackColor: 'blue' });
        expect(sc.style.scrollbarColor).toBe('red blue');
    });
    it('keeps the native bar visible (hiding marker excluded)', () => {
        const { el } = make();
        new Scrollbar({ element: el, mode: 'css' });
        expect(el.hasAttribute('data-scrollbar-css')).toBe(true);
        expect(document.head.querySelector('style[data-scrollbar-base]').textContent)
            .toContain(':not([data-scrollbar-css])');
    });
    it('fires onInit but not onScroll', () => {
        const { el, sc } = make();
        const onInit = vi.fn();
        const onScroll = vi.fn();
        new Scrollbar({ element: el, mode: 'css', onInit, onScroll });
        sc.dispatchEvent(new Event('scroll'));
        expect(onInit).toHaveBeenCalledTimes(1);
        expect(onScroll).not.toHaveBeenCalled();
    });
    it('destroy restores previous inline styles', () => {
        const { el, sc } = make();
        sc.style.scrollbarWidth = 'none';
        const sb = new Scrollbar({ element: el, mode: 'css', thumbColor: 'red' });
        sb.destroy();
        expect(sc.style.scrollbarWidth).toBe('none');
        expect(sc.style.scrollbarColor).toBe('');
        expect(el.hasAttribute('data-scrollbar-css')).toBe(false);
    });
    it('update({ thumbColor }) re-applies scrollbar-color', () => {
        const { el, sc } = make();
        const sb = new Scrollbar({ element: el, mode: 'css', thumbColor: 'red' });
        sb.update({ thumbColor: 'green' });
        expect(sc.style.scrollbarColor.startsWith('green')).toBe(true);
    });
    it('update({ thumbColor }) null -> set -> null restores the original inline value', () => {
        const { el, sc } = make();
        sc.style.scrollbarColor = 'black white';
        const sb = new Scrollbar({ element: el, mode: 'css' });
        expect(sc.style.scrollbarColor).toBe('black white');
        sb.update({ thumbColor: 'green' });
        expect(sc.style.scrollbarColor.startsWith('green')).toBe(true);
        sb.update({ thumbColor: null });
        expect(sc.style.scrollbarColor).toBe('black white');
    });
    it('switches native -> css -> native without leaks', () => {
        const { el, sc } = make();
        const add = vi.spyOn(sc, 'addEventListener');
        const remove = vi.spyOn(sc, 'removeEventListener');
        const sb = new Scrollbar({ element: el });
        expect(tracks(el)).toBe(1);
        sb.update({ mode: 'css' });
        expect(tracks(el)).toBe(0);
        expect(sc.style.scrollbarWidth).toBe('auto');
        expect(remove).toHaveBeenCalledWith('scroll', expect.any(Function));
        sb.update({ mode: 'native' });
        expect(tracks(el)).toBe(1);
        expect(sc.style.scrollbarWidth).toBe('');
        expect(sc.style.scrollbarColor).toBe('');
        expect(el.hasAttribute('data-scrollbar-css')).toBe(false);
        expect(add).toHaveBeenCalledTimes(2);
        expect(remove).toHaveBeenCalledTimes(1);
    });
});

describe('touch opt-out', () => {
    const coarse = (matches) => { window.matchMedia = vi.fn(() => ({ matches })); };
    it('is inactive on coarse pointers with disableTouch', () => {
        coarse(true);
        const { el } = make();
        const onInit = vi.fn();
        const onDestroy = vi.fn();
        const sb = new Scrollbar({ element: el, onInit, onDestroy });
        expect(sb.active).toBe(false);
        expect(tracks(el)).toBe(0);
        expect(document.head.querySelector('style[data-scrollbar-base]')).toBeNull();
        expect(document.head.querySelector('style[data-scrollbar-page]')).toBeNull();
        const layoutCss = document.head.querySelector('style[data-scrollbar-layout]').textContent;
        expect(layoutCss).toContain('overflow:auto');
        expect(layoutCss).not.toContain('scrollbar-width');
        expect(layoutCss).not.toContain('::-webkit-scrollbar');
        expect(onInit).not.toHaveBeenCalled();
        expect(() => { sb.update({}); sb.disable(); sb.enable(); sb.destroy(); }).not.toThrow();
        expect(onDestroy).not.toHaveBeenCalled();
    });
    it('is active on coarse pointers when disableTouch is false', () => {
        coarse(true);
        const { el } = make();
        expect(new Scrollbar({ element: el, disableTouch: false }).active).toBe(true);
    });
    it('is active when matchMedia is absent or non-coarse', () => {
        const a = make();
        expect(new Scrollbar({ element: a.el }).active).toBe(true);
        coarse(false);
        const b = make();
        expect(new Scrollbar({ element: b.el }).active).toBe(true);
    });
});
