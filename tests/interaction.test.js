import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import Scrollbar from '../src/js/core/Scrollbar.js';
import { mockLayout, mockTrackLength } from './helpers.js';

let restore;
const make = () => {
    document.body.innerHTML =
        '<div id="a" class="c--scrollbar-a"><div class="c--scrollbar-a__content"></div></div>';
    const el = document.getElementById('a');
    const sc = el.querySelector('.c--scrollbar-a__content');
    mockLayout(sc, { clientHeight: 200, scrollHeight: 1000, clientWidth: 200, scrollWidth: 1000 });
    return { el, sc };
};
// True when the injected rule hides the native bar of el's __content.
const hides = (el) => {
    const css = document.head.querySelector('style[data-scrollbar-base]').textContent;
    return el.querySelector('.c--scrollbar-a__content').matches(/(?:^|\})([^{}]+)\{scrollbar-width:none\}/.exec(css)[1]);
};
const ptr = (target, type, o = {}) => target.dispatchEvent(new MouseEvent(type, { bubbles: true, ...o }));

beforeEach(() => { restore = mockTrackLength(200); vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); restore(); document.head.innerHTML = ''; });

describe('dragging', () => {
    it('drags the thumb through the seam and toggles draggingClass', () => {
        const { el, sc } = make();
        new Scrollbar({ element: el });
        const thumb = el.querySelector('.c--scrollbar-a__overlay__item');
        ptr(thumb, 'pointerdown', { clientY: 10 });
        expect(el.classList.contains('c--scrollbar-a--second')).toBe(true);
        ptr(document, 'pointermove', { clientY: 90, buttons: 1 });
        expect(sc.scrollTop).toBe(400);
        ptr(document, 'pointerup', { clientY: 90 });
        expect(el.classList.contains('c--scrollbar-a--second')).toBe(false);
        ptr(document, 'pointermove', { clientY: 190, buttons: 1 });
        expect(sc.scrollTop).toBe(400);
    });
    it('drags the x axis', () => {
        const { el, sc } = make();
        new Scrollbar({ element: el, axis: 'x' });
        ptr(el.querySelector('.c--scrollbar-a__overlay__item'), 'pointerdown', { clientX: 0 });
        ptr(document, 'pointermove', { clientX: 80, buttons: 1 });
        expect(sc.scrollLeft).toBe(400);
    });
    it('destroy mid-drag removes drag listeners', () => {
        const { el, sc } = make();
        const sb = new Scrollbar({ element: el });
        ptr(el.querySelector('.c--scrollbar-a__overlay__item'), 'pointerdown', { clientY: 0 });
        sb.destroy();
        ptr(document, 'pointermove', { clientY: 80, buttons: 1 });
        expect(sc.scrollTop).toBe(0);
    });
});

describe('drag buttons and stuck drags', () => {
    it.each([[1, 'middle'], [2, 'right']])('ignores button %i (%s)', (button) => {
        const { el, sc } = make();
        new Scrollbar({ element: el });
        const thumb = el.querySelector('.c--scrollbar-a__overlay__item');
        ptr(thumb, 'pointerdown', { clientY: 10, button, buttons: button === 1 ? 4 : 2, cancelable: true });
        expect(el.classList.contains('c--scrollbar-a--second')).toBe(false);
        ptr(document, 'pointermove', { clientY: 90, buttons: 0 });
        expect(sc.scrollTop).toBe(0);
    });
    it('a move with no button held ends the drag (pointerup was swallowed)', () => {
        const { el, sc } = make();
        new Scrollbar({ element: el });
        ptr(el.querySelector('.c--scrollbar-a__overlay__item'), 'pointerdown', { clientY: 10, button: 0, buttons: 1 });
        ptr(document, 'pointermove', { clientY: 50, buttons: 1 });
        expect(sc.scrollTop).toBe(200);
        ptr(document, 'pointermove', { clientY: 190, buttons: 0 });
        expect(el.classList.contains('c--scrollbar-a--second')).toBe(false);
        expect(sc.scrollTop).toBe(200);
        ptr(document, 'pointermove', { clientY: 190, buttons: 1 });
        expect(sc.scrollTop).toBe(200);
    });
    it('lostpointercapture ends the drag', () => {
        const { el, sc } = make();
        new Scrollbar({ element: el });
        const thumb = el.querySelector('.c--scrollbar-a__overlay__item');
        ptr(thumb, 'pointerdown', { clientY: 10, buttons: 1 });
        thumb.dispatchEvent(new Event('lostpointercapture'));
        expect(el.classList.contains('c--scrollbar-a--second')).toBe(false);
        ptr(document, 'pointermove', { clientY: 90, buttons: 1 });
        expect(sc.scrollTop).toBe(0);
    });
});

describe('active class / autoHide', () => {
    it('adds activeClass on scroll and removes after autoHideDelay', () => {
        const { el, sc } = make();
        new Scrollbar({ element: el, autoHideDelay: 500 });
        sc.dispatchEvent(new Event('scroll'));
        expect(el.classList.contains('c--scrollbar-a--is-active')).toBe(true);
        vi.advanceTimersByTime(499);
        expect(el.classList.contains('c--scrollbar-a--is-active')).toBe(true);
        vi.advanceTimersByTime(1);
        expect(el.classList.contains('c--scrollbar-a--is-active')).toBe(false);
    });
    it('destroy cancels the pending timer', () => {
        const { el, sc } = make();
        const sb = new Scrollbar({ element: el });
        sc.dispatchEvent(new Event('scroll'));
        sb.destroy();
        expect(vi.getTimerCount()).toBe(0);
        expect(el.classList.contains('c--scrollbar-a--is-active')).toBe(false);
    });
});

describe('callbacks', () => {
    it('onInit once, onScroll with progress, onDestroy once', () => {
        const { el, sc } = make();
        const onInit = vi.fn(), onScroll = vi.fn(), onDestroy = vi.fn();
        const sb = new Scrollbar({ element: el, axis: 'both', onInit, onScroll, onDestroy });
        expect(onInit).toHaveBeenCalledTimes(1);
        expect(onInit).toHaveBeenCalledWith(el);
        sc.scrollTop = 400;
        sc.dispatchEvent(new Event('scroll'));
        expect(onScroll).toHaveBeenCalledWith({ x: 0, y: 400, progressX: 0, progressY: 0.5 }, el);
        sb.destroy();
        sb.destroy();
        expect(onDestroy).toHaveBeenCalledTimes(1);
        expect(onDestroy).toHaveBeenCalledWith(el);
    });
    it('progress is 0 for a non-overflowing axis', () => {
        const { el, sc } = make();
        mockLayout(sc, { clientHeight: 200, scrollHeight: 200 });
        const onScroll = vi.fn();
        new Scrollbar({ element: el, onScroll });
        sc.dispatchEvent(new Event('scroll'));
        expect(onScroll.mock.calls[0][0].progressY).toBe(0);
    });
});

describe('enable / disable', () => {
    it('disable removes tracks and listeners, enable restores', () => {
        const { el, sc } = make();
        const onScroll = vi.fn();
        const sb = new Scrollbar({ element: el, onScroll });
        sb.disable();
        sb.disable();
        expect(el.querySelectorAll('[data-scrollbar-axis]').length).toBe(0);
        expect(el.hasAttribute('data-scrollbar-disabled')).toBe(true);
        sc.dispatchEvent(new Event('scroll'));
        expect(onScroll).not.toHaveBeenCalled();
        sb.update({ axis: 'both' });
        expect(el.querySelectorAll('[data-scrollbar-axis]').length).toBe(0);
        sb.enable();
        sb.enable();
        expect(el.hasAttribute('data-scrollbar-disabled')).toBe(false);
        expect(el.querySelectorAll('.c--scrollbar-a__overlay[data-scrollbar-axis="y"]').length).toBe(1);
        expect(el.querySelectorAll('.c--scrollbar-a__overlay[data-scrollbar-axis="x"]').length).toBe(1);
        sc.dispatchEvent(new Event('scroll'));
        expect(onScroll).toHaveBeenCalledTimes(1);
    });
    it('base css only hides the native bar while an instance is active (not disabled)', () => {
        const { el, sc } = make();
        const sb = new Scrollbar({ element: el });
        const css = document.head.querySelector('style[data-scrollbar-base]').textContent;
        const sel = /(?:^|\})([^{}]+)\{scrollbar-width:none\}/.exec(css)[1];
        expect(sel).toContain('[data-scrollbar-style]');
        expect(sel).toContain('>');
        expect(sc.matches(sel)).toBe(true);
        sb.disable();
        expect(sc.matches(sel)).toBe(false);
    });
    it('destroy after disable does not throw and calls onDestroy once', () => {
        const { el } = make();
        const onDestroy = vi.fn();
        const sb = new Scrollbar({ element: el, onDestroy });
        sb.disable();
        sb.destroy();
        expect(onDestroy).toHaveBeenCalledTimes(1);
    });
});

describe('destroy restores native bar', () => {
    it('destroyed element matches the native-bar-visible state', () => {
        const { el } = make();
        const sb = new Scrollbar({ element: el });
        expect(hides(el)).toBe(true);
        sb.destroy();
        expect(hides(el)).toBe(false);
    });
    it('a new instance after destroy hides the native bar again', () => {
        const { el } = make();
        new Scrollbar({ element: el }).destroy();
        new Scrollbar({ element: el });
        expect(hides(el)).toBe(true);
        expect(el.querySelectorAll('.c--scrollbar-a__overlay[data-scrollbar-axis="y"]').length).toBe(1);
    });
    it('a replacement instance clears the attribute', () => {
        const { el } = make();
        new Scrollbar({ element: el });
        new Scrollbar({ element: el });
        expect(el.hasAttribute('data-scrollbar-disabled')).toBe(false);
    });
    it('enable() after disable() clears the attribute', () => {
        const { el } = make();
        const sb = new Scrollbar({ element: el });
        sb.disable();
        expect(el.hasAttribute('data-scrollbar-disabled')).toBe(true);
        sb.enable();
        expect(el.hasAttribute('data-scrollbar-disabled')).toBe(false);
    });
});
