import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import Scrollbar from '../src/js/core/Scrollbar.js';
import { mockLayout, mockPage, mockTrackLength } from './helpers.js';

let queue;
let page;
let restoreTrack;
const flush = (n = 500) => {
    for (let i = 0; i < n && queue.size; i++) {
        const [id, cb] = queue.entries().next().value;
        queue.delete(id);
        cb(0);
    }
};
const pageStyle = () => document.querySelectorAll('style[data-scrollbar-page]').length;
const trackCount = (host) => host.querySelectorAll(':scope > .scrollbar__wrapper').length;
const wheel = (target, init) => {
    const e = new WheelEvent('wheel', { cancelable: true, bubbles: true, ...init });
    const spy = vi.spyOn(e, 'preventDefault');
    target.dispatchEvent(e);
    return spy;
};

beforeEach(() => {
    document.body.innerHTML = '';
    page = mockPage();
    restoreTrack = mockTrackLength(200);
    queue = new Map();
    let id = 0;
    vi.stubGlobal('requestAnimationFrame', vi.fn((cb) => { queue.set(++id, cb); return id; }));
    vi.stubGlobal('cancelAnimationFrame', vi.fn((i) => { queue.delete(i); }));
});
afterEach(() => {
    document.head.innerHTML = '';
    document.body.innerHTML = '';
    document.documentElement.style.scrollbarWidth = '';
    document.documentElement.style.scrollbarColor = '';
    delete window.matchMedia;
    restoreTrack();
    page.restore();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

describe('page mode', () => {
    it('accepts body without __content and manages the hide style', () => {
        let sb;
        expect(() => { sb = new Scrollbar({ element: 'body' }); }).not.toThrow();
        expect(pageStyle()).toBe(1);
        expect(document.querySelector('style[data-scrollbar-page]').textContent).toContain('scrollbar-width:none');
        sb.disable();
        expect(pageStyle()).toBe(0);
        sb.enable();
        expect(pageStyle()).toBe(1);
        sb.destroy();
        expect(pageStyle()).toBe(0);
    });
    it('accepts html, document.body and documentElement', () => {
        ['html', document.body, document.documentElement].forEach((element) => {
            const sb = new Scrollbar({ element });
            expect(trackCount(document.body)).toBe(1);
            sb.destroy();
        });
    });
    it('appends fixed tracks to body and positions the thumb on window scroll', () => {
        const sb = new Scrollbar({ element: 'body', axis: 'both' });
        expect(trackCount(document.body)).toBe(2);
        expect(document.head.querySelector('style[data-scrollbar-base]').textContent).toContain('position:fixed');
        page.pos.top = 400;
        window.dispatchEvent(new Event('scroll'));
        const thumb = document.body.querySelector('.scrollbar__wrapper--y .scrollbar__item');
        expect(thumb.style.height).toBe('40px');
        expect(thumb.style.transform).toBe('translateY(80px)');
        sb.destroy();
        expect(trackCount(document.body)).toBe(0);
    });
    it('emits onScroll from window scroll', () => {
        const onScroll = vi.fn();
        new Scrollbar({ element: 'body', onScroll });
        page.pos.top = 400;
        window.dispatchEvent(new Event('scroll'));
        expect(onScroll).toHaveBeenCalledWith({ x: 0, y: 400, progressX: 0, progressY: 0.5 }, document.body);
    });
    it('drag moves window scroll', () => {
        new Scrollbar({ element: 'body' });
        const thumb = document.body.querySelector('.scrollbar__item');
        thumb.dispatchEvent(new MouseEvent('pointerdown', { clientY: 0, bubbles: true, cancelable: true }));
        document.dispatchEvent(new MouseEvent('pointermove', { clientY: 80, buttons: 1, bubbles: true }));
        expect(page.scrollTo).toHaveBeenCalled();
        expect(page.pos.top).toBeCloseTo(400, 0);
    });
    it('scrollTo works instantly and smoothly', () => {
        const sb = new Scrollbar({ element: 'body' });
        sb.scrollTo({ y: 300 });
        expect(page.pos.top).toBe(300);
        sb.scrollTo({ y: 5000 });
        expect(page.pos.top).toBe(800);
        sb.scrollTo({ y: 0 }, true);
        flush();
        expect(page.pos.top).toBe(0);
    });
    it('simulated wheel animates the page', () => {
        new Scrollbar({ element: 'body', mode: 'simulated' });
        const spy = wheel(document.body, { deltaY: 100 });
        expect(spy).toHaveBeenCalled();
        flush();
        expect(page.pos.top).toBeCloseTo(100, 0);
    });
    it('simulated wheel ignores an event default-prevented by a nested handler', () => {
        document.body.innerHTML = '<div id="g"></div>';
        new Scrollbar({ element: 'body', mode: 'simulated' });
        const g = document.getElementById('g');
        g.addEventListener('wheel', (e) => e.preventDefault());
        const e = new WheelEvent('wheel', { cancelable: true, bubbles: true, deltaY: 100 });
        const spy = vi.spyOn(e, 'preventDefault');
        g.dispatchEvent(e);
        expect(spy).toHaveBeenCalledTimes(1);
        expect(queue.size).toBe(0);
        flush();
        expect(page.pos.top).toBe(0);
        expect(wheel(document.body, { deltaY: 100 })).toHaveBeenCalled();
    });
    it('smooth scrollTo is immediate with reduced motion', () => {
        const sb = new Scrollbar({ element: 'body', mode: 'simulated' });
        window.matchMedia = (q) => ({ matches: q.includes('prefers-reduced-motion') });
        sb.scrollTo({ y: 300 }, true);
        expect(page.pos.top).toBe(300);
        expect(queue.size).toBe(0);
    });
    it('simulated wheel does not hijack a nested scrollable with room', () => {
        document.body.innerHTML = '<div id="d" style="overflow:auto"><p id="p"></p></div>';
        const d = document.getElementById('d');
        mockLayout(d, { clientHeight: 100, scrollHeight: 500 });
        Object.defineProperty(d, 'scrollTop', { configurable: true, get: () => 50 });
        new Scrollbar({ element: 'body', mode: 'simulated' });
        const spy = wheel(document.getElementById('p'), { deltaY: 100 });
        expect(spy).not.toHaveBeenCalled();
        expect(queue.size).toBe(0);
        // at the inner bottom edge the page takes over
        Object.defineProperty(d, 'scrollTop', { configurable: true, get: () => 400 });
        expect(wheel(document.getElementById('p'), { deltaY: 100 })).toHaveBeenCalled();
    });
    describe('wheel: overscroll-behavior and modal dialogs', () => {
        const setup = (cssFor, layout = {}, axis = 'y') => {
            document.body.innerHTML = '<div id="d" style="overflow:auto"><p id="p"></p></div>';
            const d = document.getElementById('d');
            mockLayout(d, { clientHeight: 100, scrollHeight: 500, clientWidth: 100, scrollWidth: 500, ...layout });
            Object.defineProperty(d, 'scrollTop', { configurable: true, get: () => 400 });
            Object.defineProperty(d, 'scrollLeft', { configurable: true, get: () => 400 });
            const real = window.getComputedStyle.bind(window);
            const calls = [];
            vi.spyOn(window, 'getComputedStyle').mockImplementation((n) => {
                calls.push(n);
                return n === d ? { overflow: 'auto', overflowX: 'auto', overflowY: 'auto', ...cssFor } : real(n);
            });
            new Scrollbar({ element: 'body', mode: 'simulated', axis });
            return { d, calls, p: document.getElementById('p') };
        };
        it.each(['contain', 'none'])('does not chain from a nested scroller at its end with overscroll-behavior-y: %s', (v) => {
            const { p } = setup({ overscrollBehaviorY: v });
            const spy = wheel(p, { deltaY: 100 });
            expect(spy).not.toHaveBeenCalled();
            expect(queue.size).toBe(0);
            flush();
            expect(page.pos.top).toBe(0);
        });
        it('still chains to the page with overscroll-behavior-y: auto', () => {
            const { p } = setup({ overscrollBehaviorY: 'auto' });
            expect(wheel(p, { deltaY: 100 })).toHaveBeenCalled();
        });
        it('falls back to the overscroll-behavior shorthand', () => {
            const { p } = setup({ overscrollBehavior: 'contain' });
            expect(wheel(p, { deltaY: 100 })).not.toHaveBeenCalled();
        });
        it('uses the -x value for a horizontal wheel', () => {
            const { p } = setup({ overscrollBehaviorX: 'contain', overscrollBehaviorY: 'auto' });
            expect(wheel(p, { deltaX: 100 })).not.toHaveBeenCalled();
            expect(wheel(p, { deltaY: 100 })).toHaveBeenCalled();
        });
        it('does not block when the contain ancestor does not overflow (vertical)', () => {
            const { p } = setup({ overscrollBehaviorY: 'contain' }, { scrollHeight: 100 });
            expect(wheel(p, { deltaY: 100 })).toHaveBeenCalled();
            flush();
            expect(page.pos.top).toBeCloseTo(100, 0);
        });
        it('still blocks when the contain ancestor overflows and is at its end (vertical)', () => {
            const { p } = setup({ overscrollBehaviorY: 'contain' }, { scrollHeight: 500 });
            expect(wheel(p, { deltaY: 100 })).not.toHaveBeenCalled();
            expect(queue.size).toBe(0);
        });
        it('does not block when the contain ancestor does not overflow (horizontal)', () => {
            const { p } = setup({ overscrollBehaviorX: 'contain' }, { scrollWidth: 100 }, 'both');
            expect(wheel(p, { deltaX: 100 })).toHaveBeenCalled();
        });
        it('still blocks when the contain ancestor overflows and is at its end (horizontal)', () => {
            const { p } = setup({ overscrollBehaviorX: 'contain' }, { scrollWidth: 500 }, 'both');
            expect(wheel(p, { deltaX: 100 })).not.toHaveBeenCalled();
        });
        it('calls getComputedStyle once per ancestor per event', () => {
            const { p, calls } = setup({ overscrollBehaviorY: 'auto' });
            calls.length = 0;
            wheel(p, { deltaY: 100 });
            expect(calls.filter((n) => n === p.parentElement)).toHaveLength(1);
        });
        it('ignores a wheel inside a modal dialog (:modal supported)', () => {
            document.body.innerHTML = '<dialog id="m"><p id="p"></p></dialog>';
            new Scrollbar({ element: 'body', mode: 'simulated' });
            const orig = Element.prototype.closest;
            vi.spyOn(Element.prototype, 'closest').mockImplementation(function (sel) {
                return sel === 'dialog:modal' ? document.getElementById('m') : orig.call(this, sel);
            });
            expect(wheel(document.getElementById('p'), { deltaY: 100 })).not.toHaveBeenCalled();
            expect(queue.size).toBe(0);
        });
        it('falls back to dialog[open] when :modal throws', () => {
            document.body.innerHTML = '<dialog id="m" open><p id="p"></p></dialog><p id="q"></p>';
            new Scrollbar({ element: 'body', mode: 'simulated' });
            const orig = Element.prototype.closest;
            const sels = [];
            vi.spyOn(Element.prototype, 'closest').mockImplementation(function (sel) {
                sels.push(sel);
                if (sel === 'dialog:modal') throw new SyntaxError('unsupported');
                return orig.call(this, sel);
            });
            expect(wheel(document.getElementById('p'), { deltaY: 100 })).not.toHaveBeenCalled();
            expect(sels).toContain('dialog[open]');
            expect(wheel(document.getElementById('q'), { deltaY: 100 })).toHaveBeenCalled();
        });
    });
    describe('wheel: scroll-locked page (overflow hidden/clip on html or body)', () => {
        afterEach(() => {
            document.documentElement.removeAttribute('style');
            document.body.removeAttribute('style');
        });
        it.each([
            ['html', 'overflow', 'hidden'],
            ['body', 'overflow', 'hidden'],
            ['html', 'overflowY', 'clip'],
            ['body', 'overflowY', 'hidden'],
        ])('leaves a vertical wheel alone when %s has %s: %s', (who, prop, value) => {
            new Scrollbar({ element: 'body', mode: 'simulated' });
            (who === 'html' ? document.documentElement : document.body).style[prop] = value;
            expect(wheel(document.body, { deltaY: 100 })).not.toHaveBeenCalled();
            expect(queue.size).toBe(0);
            flush();
            expect(page.pos.top).toBe(0);
        });
        it('still eases when the page is not locked', () => {
            new Scrollbar({ element: 'body', mode: 'simulated' });
            document.body.style.overflow = 'visible';
            document.documentElement.style.overflow = 'auto';
            expect(wheel(document.body, { deltaY: 100 })).toHaveBeenCalled();
            flush();
            expect(page.pos.top).toBeCloseTo(100, 0);
        });
        it('checks the wheel axis only: overflow-x hidden blocks x, not y', () => {
            new Scrollbar({ element: 'body', mode: 'simulated', axis: 'both' });
            document.body.style.overflowX = 'hidden';
            expect(wheel(document.body, { deltaX: 100 })).not.toHaveBeenCalled();
            expect(queue.size).toBe(0);
            expect(wheel(document.body, { deltaY: 100 })).toHaveBeenCalled();
            flush();
            expect(page.pos.top).toBeCloseTo(100, 0);
            expect(page.pos.left).toBe(0);
        });
        it('overflow-y hidden on html blocks y but not x', () => {
            new Scrollbar({ element: 'body', mode: 'simulated', axis: 'both' });
            document.documentElement.style.overflowY = 'hidden';
            expect(wheel(document.body, { deltaY: 100 })).not.toHaveBeenCalled();
            expect(wheel(document.body, { deltaX: 100 })).toHaveBeenCalled();
            flush();
            expect(page.pos.left).toBeCloseTo(100, 0);
            expect(page.pos.top).toBe(0);
        });
    });
    it('css mode sets and restores documentElement and keeps the native bar', () => {
        document.documentElement.style.scrollbarWidth = 'auto';
        const sb = new Scrollbar({ element: 'body', mode: 'css', style: 'secondary' });
        expect(document.documentElement.style.scrollbarWidth).toBe('thin');
        expect(pageStyle()).toBe(0);
        expect(trackCount(document.body)).toBe(0);
        sb.destroy();
        expect(document.documentElement.style.scrollbarWidth).toBe('auto');
    });
    it('touch opt-out is inert', () => {
        window.matchMedia = () => ({ matches: true });
        new Scrollbar({ element: 'body' });
        expect(pageStyle()).toBe(0);
        expect(trackCount(document.body)).toBe(0);
    });
    it('coexists with a container instance', () => {
        document.body.innerHTML = '<div id="d" class="scrollbar"><div class="scrollbar__content"></div></div>';
        const d = document.getElementById('d');
        mockLayout(d.firstElementChild, { clientHeight: 100, scrollHeight: 400 });
        const inner = new Scrollbar({ element: d });
        const outer = new Scrollbar({ element: 'body' });
        expect(trackCount(d)).toBe(1);
        expect(trackCount(document.body)).toBe(1);
        page.pos.top = 400;
        window.dispatchEvent(new Event('scroll'));
        expect(document.body.querySelector(':scope > .scrollbar__wrapper--y .scrollbar__item').style.transform).toBe('translateY(80px)');
        expect(d.querySelector('.scrollbar__item').style.transform).toBe('translateY(0px)');
        outer.destroy();
        expect(trackCount(d)).toBe(1);
        expect(trackCount(document.body)).toBe(0);
        inner.destroy();
        expect(trackCount(d)).toBe(0);
    });
    it('documentElement is treated as body: hooks, classes and tracks share one element', () => {
        const onInit = vi.fn();
        new Scrollbar({ element: document.documentElement, autoHide: true, onInit });
        expect(onInit).toHaveBeenCalledWith(document.body);
        expect(document.documentElement.hasAttribute('data-scrollbar-autohide')).toBe(false);
        expect(document.body.getAttribute('data-scrollbar-autohide')).toBe('true');
        const track = document.body.querySelector(':scope > .scrollbar__wrapper--y');
        expect(track.matches('[data-scrollbar-autohide] > .scrollbar__wrapper--y')).toBe(true);
        page.pos.top = 100;
        window.dispatchEvent(new Event('scroll'));
        expect(document.body.classList.contains('scrollbar--is-scrolling')).toBe(true);
        expect(document.documentElement.classList.contains('scrollbar--is-scrolling')).toBe(false);
    });
    it('body and documentElement instances replace each other (one set of tracks, one wheel handler)', () => {
        const onDestroy = vi.fn();
        const a = new Scrollbar({ element: 'body', mode: 'simulated', onDestroy });
        const b = new Scrollbar({ element: document.documentElement, mode: 'simulated' });
        expect(onDestroy).toHaveBeenCalledTimes(1);
        expect(trackCount(document.body)).toBe(1);
        const spy = vi.spyOn(b, '_wheel');
        const spyA = vi.spyOn(a, '_wheel');
        wheel(document.body, { deltaY: 100 });
        expect(spy).toHaveBeenCalledTimes(1);
        expect(spyA).not.toHaveBeenCalled();
        new Scrollbar({ element: 'html' });
        expect(trackCount(document.body)).toBe(1);
    });
    it('body never gets the block class, and gets the variant modifier from style', () => {
        const sb = new Scrollbar({ element: 'body', style: 'secondary' });
        expect(document.body.classList.contains('scrollbar')).toBe(false);
        expect(document.body.classList.contains('scrollbar--secondary')).toBe(true);
        sb.update({ style: 'primary' });
        expect(document.body.classList.contains('scrollbar')).toBe(false);
        expect(document.body.classList.contains('scrollbar--secondary')).toBe(false);
        sb.destroy();
        expect(document.body.classList.contains('scrollbar')).toBe(false);
    });
    it('keeps the hide style until the last page instance is gone', () => {
        const a = new Scrollbar({ element: 'body' });
        const b = new Scrollbar({ element: 'html' });
        expect(pageStyle()).toBe(1);
        a.destroy();
        expect(pageStyle()).toBe(1);
        b.destroy();
        expect(pageStyle()).toBe(0);
    });
});
