import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'fs';
import Scrollbar from '../src/js/core/Scrollbar.js';
import { mockLayout, mockTrackLength } from './helpers.js';

let restore;
const make = (cls = 'scrollbar') => {
    document.body.innerHTML = '<div id="a"><div></div></div>';
    const el = document.getElementById('a');
    el.className = cls;
    el.firstElementChild.className = `${cls}__content`;
    mockLayout(el.firstElementChild, { clientHeight: 200, scrollHeight: 1000 });
    return el;
};

beforeEach(() => { restore = mockTrackLength(200); });
afterEach(() => {
    restore();
    document.head.innerHTML = '';
    document.body.innerHTML = '';
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

describe('throwing user callbacks', () => {
    it('a throwing onInit still returns a working instance and reports the error', () => {
        const report = vi.fn();
        vi.stubGlobal('reportError', report);
        const err = new Error('boom');
        const el = make();
        let sb;
        expect(() => { sb = new Scrollbar({ element: el, onInit: () => { throw err; } }); }).not.toThrow();
        expect(report).toHaveBeenCalledWith(err);
        expect(el.querySelectorAll('.scrollbar__wrapper--y').length).toBe(1);
        sb.destroy();
        expect(el.querySelectorAll('.scrollbar__wrapper').length).toBe(0);
    });
    it("a previous instance's throwing onDestroy does not abort the replacement", () => {
        const report = vi.fn();
        vi.stubGlobal('reportError', report);
        const el = make();
        new Scrollbar({ element: el, onDestroy: () => { throw new Error('old'); } });
        const onInit = vi.fn();
        expect(() => new Scrollbar({ element: el, onInit })).not.toThrow();
        expect(onInit).toHaveBeenCalledTimes(1);
        expect(el.querySelectorAll('.scrollbar__wrapper--y').length).toBe(1);
        expect(report).toHaveBeenCalledTimes(1);
    });
    it('a throwing onScroll does not break the scroll handler', () => {
        const report = vi.fn();
        vi.stubGlobal('reportError', report);
        const el = make();
        new Scrollbar({ element: el, onScroll: () => { throw new Error('s'); } });
        const sc = el.firstElementChild;
        sc.scrollTop = 400;
        expect(() => sc.dispatchEvent(new Event('scroll'))).not.toThrow();
        expect(report).toHaveBeenCalledTimes(1);
        expect(el.querySelector('.scrollbar__item').style.transform).toBe('translateY(80px)');
    });
    it('rethrows asynchronously when reportError is missing', () => {
        vi.stubGlobal('reportError', undefined);
        vi.useFakeTimers();
        const err = new Error('later');
        expect(() => new Scrollbar({ element: make(), onInit: () => { throw err; } })).not.toThrow();
        expect(() => vi.runAllTimers()).toThrow(err);
    });
});

describe('update() of element and removed options', () => {
    it('ignores element and baseClass', () => {
        const el = make();
        const sb = new Scrollbar({ element: el });
        sb.update({ element: 'body', baseClass: 'other', axis: 'both' });
        expect(sb.options.element).toBe(el);
        expect(el.querySelectorAll('.scrollbar__wrapper--x').length).toBe(1);
        expect(el.querySelectorAll('.other__wrapper').length).toBe(0);
    });
    it('baseClass, activeClass and draggingClass do not rename the state classes', () => {
        vi.useFakeTimers();
        const el = make();
        const sb = new Scrollbar({ element: el, baseClass: 'b', activeClass: 'a', draggingClass: 'd' });
        el.firstElementChild.dispatchEvent(new Event('scroll'));
        el.querySelector('.scrollbar__item').dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
        expect(el.classList.contains('scrollbar--is-scrolling')).toBe(true);
        expect(el.classList.contains('scrollbar--is-active')).toBe(true);
        sb.update({ activeClass: 'on', draggingClass: 'grab' });
        expect(el.classList.contains('scrollbar--is-scrolling')).toBe(true);
        expect(el.classList.contains('scrollbar--is-active')).toBe(true);
        expect(el.classList.contains('on') || el.classList.contains('grab') || el.classList.contains('a')).toBe(false);
        document.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
        vi.runAllTimers();
        expect(el.classList.contains('scrollbar--is-active')).toBe(false);
        expect(el.classList.contains('scrollbar--is-scrolling')).toBe(false);
        vi.useRealTimers();
    });
});

describe('types', () => {
    it('scrollTo position is optional, as in the JS (= {})', () => {
        const dts = readFileSync('src/types/index.d.ts', 'utf8');
        expect(dts).toMatch(/scrollTo\(position\?: \{ x\?: number; y\?: number \}, smooth\?: boolean\): void;/);
    });
});
