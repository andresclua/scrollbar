import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'fs';
import Scrollbar from '../src/js/core/Scrollbar.js';
import { mockLayout, mockTrackLength, installCssEscape } from './helpers.js';

let restore;
const make = (cls = 'c--scrollbar-a') => {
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
        expect(el.querySelectorAll('.c--scrollbar-a__overlay[data-scrollbar-axis="y"]').length).toBe(1);
        sb.destroy();
        expect(el.querySelectorAll('[data-scrollbar-axis]').length).toBe(0);
    });
    it("a previous instance's throwing onDestroy does not abort the replacement", () => {
        const report = vi.fn();
        vi.stubGlobal('reportError', report);
        const el = make();
        new Scrollbar({ element: el, onDestroy: () => { throw new Error('old'); } });
        const onInit = vi.fn();
        expect(() => new Scrollbar({ element: el, onInit })).not.toThrow();
        expect(onInit).toHaveBeenCalledTimes(1);
        expect(el.querySelectorAll('.c--scrollbar-a__overlay[data-scrollbar-axis="y"]').length).toBe(1);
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
        expect(el.querySelector('.c--scrollbar-a__overlay__item').style.transform).toBe('translateY(80px)');
    });
    it('rethrows asynchronously when reportError is missing', () => {
        vi.stubGlobal('reportError', undefined);
        vi.useFakeTimers();
        const err = new Error('later');
        expect(() => new Scrollbar({ element: make(), onInit: () => { throw err; } })).not.toThrow();
        expect(() => vi.runAllTimers()).toThrow(err);
    });
});

describe('update() of element, baseClass and state classes', () => {
    it('ignores element and baseClass', () => {
        const el = make();
        const sb = new Scrollbar({ element: el });
        sb.update({ element: 'body', baseClass: 'other', axis: 'both' });
        expect(sb.options.baseClass).toBe('c--scrollbar-a');
        expect(sb.options.element).toBe(el);
        expect(el.querySelectorAll('.c--scrollbar-a__overlay[data-scrollbar-axis="x"]').length).toBe(1);
        expect(el.querySelectorAll('.other__overlay[data-scrollbar-axis="x"]').length).toBe(0);
    });
    it('moves a currently applied activeClass / draggingClass to the new name', () => {
        vi.useFakeTimers();
        const el = make();
        const sb = new Scrollbar({ element: el });
        el.firstElementChild.dispatchEvent(new Event('scroll'));
        el.querySelector('.c--scrollbar-a__overlay__item').dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
        sb.update({ activeClass: 'on', draggingClass: 'grab' });
        expect(el.classList.contains('c--scrollbar-a--is-active')).toBe(false);
        expect(el.classList.contains('c--scrollbar-a--second')).toBe(false);
        expect(el.classList.contains('on')).toBe(true);
        expect(el.classList.contains('grab')).toBe(true);
        document.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
        expect(el.classList.contains('grab')).toBe(false);
        vi.runAllTimers();
        expect(el.classList.contains('on')).toBe(false);
    });
});

describe('baseClass escaping', () => {
    it('a baseClass with a colon works when CSS.escape exists', () => {
        const restoreEscape = installCssEscape();
        try {
            const el = make('ui:bar');
            expect(() => new Scrollbar({ element: el, baseClass: 'ui:bar' })).not.toThrow();
            expect(el.querySelectorAll(':scope > .ui\\:bar__overlay[data-scrollbar-axis="y"]').length).toBe(1);
            const base = document.head.querySelector('style[data-scrollbar-base="ui:bar"]').textContent;
            expect(base).toContain('.ui\\:bar[data-scrollbar-style]');
            const layout = document.head.querySelector('style[data-scrollbar-layout="ui:bar"]').textContent;
            expect(layout).toContain(':where(.ui\\:bar)');
            // the style is not injected twice
            new Scrollbar({ element: make('ui:bar'), baseClass: 'ui:bar' });
            expect(document.head.querySelectorAll('style[data-scrollbar-base]').length).toBe(1);
        } finally {
            restoreEscape();
        }
    });
    it('falls back to the raw class without CSS.escape', () => {
        expect(globalThis.CSS).toBeUndefined();
        const el = make('plain');
        new Scrollbar({ element: el, baseClass: 'plain' });
        expect(document.head.querySelector('style[data-scrollbar-layout="plain"]').textContent).toContain(':where(.plain)');
        expect(el.querySelectorAll('.plain__overlay[data-scrollbar-axis="y"]').length).toBe(1);
    });
});

describe('types', () => {
    it('scrollTo position is optional, as in the JS (= {})', () => {
        const dts = readFileSync('src/types/index.d.ts', 'utf8');
        expect(dts).toMatch(/scrollTo\(position\?: \{ x\?: number; y\?: number \}, smooth\?: boolean\): void;/);
    });
});
