import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import Scrollbar from '../src/js/core/Scrollbar.js';
import { mockLayout, mockTrackLength } from './helpers.js';

let restore;
const make = (layout = { clientHeight: 200, scrollHeight: 1000, clientWidth: 200, scrollWidth: 1000 }) => {
    document.body.innerHTML =
        '<div id="a" class="scrollbar"><div class="scrollbar__content"></div></div>';
    const el = document.getElementById('a');
    mockLayout(el.querySelector('.scrollbar__content'), layout);
    return el;
};

beforeEach(() => { restore = mockTrackLength(200); });
afterEach(() => { restore(); document.head.innerHTML = ''; });

describe('native mode', () => {
    it('creates tracks per axis', () => {
        const el = make();
        new Scrollbar({ element: el, axis: 'both' });
        expect(el.querySelectorAll('.scrollbar__wrapper--y').length).toBe(1);
        expect(el.querySelectorAll('.scrollbar__wrapper--x').length).toBe(1);
        const only = make();
        new Scrollbar({ element: only, axis: 'y' });
        expect(only.querySelector('.scrollbar__wrapper--x')).toBeNull();
        expect(only.querySelector('.scrollbar__item').getAttribute('aria-hidden')).toBe('true');
    });
    it('sizes the thumb', () => {
        const el = make();
        new Scrollbar({ element: el });
        expect(el.querySelector('.scrollbar__wrapper--y .scrollbar__item').style.height).toBe('40px');
    });
    it('moves the thumb on scroll', () => {
        const el = make();
        new Scrollbar({ element: el });
        const sc = el.querySelector('.scrollbar__content');
        sc.scrollTop = 400;
        sc.dispatchEvent(new Event('scroll'));
        expect(el.querySelector('.scrollbar__item').style.transform).toBe('translateY(80px)');
    });
    it('hides track without overflow', () => {
        const el = make({ clientHeight: 200, scrollHeight: 200 });
        new Scrollbar({ element: el });
        expect(el.querySelector('.scrollbar__wrapper--y').hidden).toBe(true);
    });
    it('no NaN with size 0', () => {
        const el = make({ clientHeight: 0, scrollHeight: 0, clientWidth: 0, scrollWidth: 0 });
        new Scrollbar({ element: el, axis: 'both' });
        expect(el.innerHTML).not.toContain('NaN');
    });
    it('throws on bad element and missing content', () => {
        expect(() => new Scrollbar({ element: '#nope' })).toThrow('Scrollbar: element not found');
        document.body.innerHTML = '<div id="b"></div>';
        expect(() => new Scrollbar({ element: '#b' })).toThrow('Scrollbar: missing .scrollbar__content');
    });
    it('second instance replaces the first', () => {
        const el = make();
        new Scrollbar({ element: el, axis: 'both' });
        new Scrollbar({ element: el, axis: 'both' });
        expect(el.querySelectorAll('.scrollbar__wrapper--y').length).toBe(1);
        expect(el.querySelectorAll('.scrollbar__wrapper--x').length).toBe(1);
    });
    it('destroy is idempotent and cleans up', () => {
        const el = make();
        const sb = new Scrollbar({ element: el, axis: 'both' });
        sb.destroy();
        expect(() => sb.destroy()).not.toThrow();
        expect(el.querySelectorAll('.scrollbar__wrapper').length).toBe(0);
    });
    it('update merges options', () => {
        const el = make();
        const sb = new Scrollbar({ element: el });
        sb.update({ minThumbSize: 60 });
        expect(el.querySelector('.scrollbar__item').style.height).toBe('60px');
    });
    it('injects base style once', () => {
        new Scrollbar({ element: make() });
        new Scrollbar({ element: make() });
        expect(document.head.querySelectorAll('style[data-scrollbar-base]').length).toBe(1);
    });
    it('update({ axis }) rebuilds tracks', () => {
        const el = make();
        const sb = new Scrollbar({ element: el, axis: 'y' });
        const count = (a) => el.querySelectorAll(`.scrollbar__wrapper--${a}`).length;
        const thumbs = (a) => el.querySelectorAll(`.scrollbar__wrapper--${a} .scrollbar__item`).length;
        sb.update({ axis: 'both' });
        expect([count('y'), count('x'), thumbs('y'), thumbs('x')]).toEqual([1, 1, 1, 1]);
        sb.update({ axis: 'both' });
        sb.update({ axis: 'x' });
        expect([count('y'), count('x'), thumbs('x')]).toEqual([0, 1, 1]);
        sb.update({ axis: 'y' });
        sb.update({ axis: 'y' });
        expect([count('y'), count('x')]).toEqual([1, 0]);
        expect(el.querySelector('.scrollbar__item').style.height).toBe('40px');
        expect(el.innerHTML).not.toContain('NaN');
    });
    it('base style makes content functional and is injected once, keyed on the fixed marker', () => {
        new Scrollbar({ element: make() });
        const css = document.head.querySelector('style[data-scrollbar-layout="scrollbar"]').textContent;
        expect(css).toMatch(/:where\(\.scrollbar__content\)\{[^}]*overflow:auto/);
        new Scrollbar({ element: make() });
        expect(document.head.querySelectorAll('style[data-scrollbar-base="scrollbar"]').length).toBe(1);
        expect(document.head.querySelector('style[data-scrollbar-base]').textContent).toContain('.scrollbar__content');
    });
    it('explicit undefined options do not override defaults', () => {
        const sb = new Scrollbar({ element: make(), axis: undefined, minThumbSize: undefined });
        expect(sb.options.axis).toBe('y');
        expect(sb.options.minThumbSize).toBe(32);
        sb.update({ minThumbSize: undefined });
        expect(sb.options.minThumbSize).toBe(32);
    });
    it('invalid axis falls back to y', () => {
        const el = make();
        new Scrollbar({ element: el, axis: 'z' });
        expect(el.querySelectorAll('.scrollbar__wrapper--y').length).toBe(1);
        expect(el.querySelectorAll('.scrollbar__wrapper--x').length).toBe(0);
    });
    describe('listener release', () => {
        let observers;
        const RealRO = globalThis.ResizeObserver;
        beforeEach(() => {
            observers = [];
            globalThis.ResizeObserver = class {
                constructor(cb) { this.cb = cb; this.disconnected = false; observers.push(this); }
                observe() {}
                disconnect() { this.disconnected = true; }
            };
        });
        afterEach(() => { globalThis.ResizeObserver = RealRO; });
        it('releases scroll listener and observer on destroy', () => {
            const el = make();
            const sb = new Scrollbar({ element: el });
            const sc = el.querySelector('.scrollbar__content');
            const spy = vi.spyOn(sb, '_render');
            sb.destroy();
            sc.dispatchEvent(new Event('scroll'));
            expect(spy).not.toHaveBeenCalled();
            expect(observers[0].disconnected).toBe(true);
        });
        it('releases the first instance when replaced', () => {
            const el = make();
            const first = new Scrollbar({ element: el });
            const spy = vi.spyOn(first, '_render');
            new Scrollbar({ element: el });
            el.querySelector('.scrollbar__content').dispatchEvent(new Event('scroll'));
            expect(spy).not.toHaveBeenCalled();
            expect(observers[0].disconnected).toBe(true);
            expect(observers[1].disconnected).toBe(false);
        });
    });
});
