import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import Scrollbar from '../src/js/core/Scrollbar.js';
import { mockLayout, mockTrackLength } from './helpers.js';

let queue;
const flush = (n = 500) => {
    for (let i = 0; i < n && queue.size; i++) {
        const [id, cb] = queue.entries().next().value;
        queue.delete(id);
        cb(0);
    }
};

const make = (layout = {}) => {
    document.body.innerHTML =
        '<div id="a" class="c--scrollbar-a"><div class="c--scrollbar-a__content"></div></div>';
    const el = document.getElementById('a');
    const sc = el.querySelector('.c--scrollbar-a__content');
    mockLayout(sc, { clientHeight: 200, scrollHeight: 1000, clientWidth: 100, scrollWidth: 500, ...layout });
    const pos = { top: 0, left: 0 };
    Object.defineProperty(sc, 'scrollTop', { configurable: true, get: () => pos.top, set: (v) => { pos.top = v; } });
    Object.defineProperty(sc, 'scrollLeft', { configurable: true, get: () => pos.left, set: (v) => { pos.left = v; } });
    return { el, sc, pos };
};
const wheel = (sc, init) => {
    const e = new WheelEvent('wheel', { cancelable: true, bubbles: true, ...init });
    const spy = vi.spyOn(e, 'preventDefault');
    sc.dispatchEvent(e);
    return spy;
};
const tracks = (el) => el.querySelectorAll('[data-scrollbar-axis]').length;

beforeEach(() => {
    queue = new Map();
    let id = 0;
    vi.stubGlobal('requestAnimationFrame', vi.fn((cb) => { queue.set(++id, cb); return id; }));
    vi.stubGlobal('cancelAnimationFrame', vi.fn((i) => { queue.delete(i); }));
});
afterEach(() => {
    document.head.innerHTML = '';
    delete window.matchMedia;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

describe('simulated mode', () => {
    it('prevents default on wheel and animates scrollTop forward', () => {
        const { el, sc, pos } = make();
        new Scrollbar({ element: el, mode: 'simulated' });
        const spy = wheel(sc, { deltaY: 100 });
        expect(spy).toHaveBeenCalled();
        flush();
        expect(pos.top).toBeGreaterThan(0);
        expect(pos.top).toBeCloseTo(100, 0);
        expect(queue.size).toBe(0);
    });
    it('ignores a wheel already default-prevented by a nested handler', () => {
        const { el, sc, pos } = make();
        sc.innerHTML = '<div id="inner"></div>';
        new Scrollbar({ element: el, mode: 'simulated' });
        const inner = document.getElementById('inner');
        inner.addEventListener('wheel', (e) => e.preventDefault());
        const e = new WheelEvent('wheel', { cancelable: true, bubbles: true, deltaY: 100 });
        inner.dispatchEvent(e);
        expect(queue.size).toBe(0);
        flush();
        expect(pos.top).toBe(0);
    });
    it('smooth scrollTo is immediate with reduced motion', () => {
        const { el, pos } = make();
        const sb = new Scrollbar({ element: el, mode: 'simulated' });
        window.matchMedia = (q) => ({ matches: q.includes('prefers-reduced-motion') });
        sb.scrollTo({ y: 300 }, true);
        expect(pos.top).toBe(300);
        expect(queue.size).toBe(0);
        sb.scrollTo({ y: 5000 }, true);
        expect(pos.top).toBe(800);
    });
    it('smooth scrollTo still animates without reduced motion', () => {
        const { el, pos } = make();
        const sb = new Scrollbar({ element: el, mode: 'simulated' });
        sb.scrollTo({ y: 300 }, true);
        expect(pos.top).toBe(0);
        expect(queue.size).toBe(1);
        flush();
        expect(pos.top).toBe(300);
    });
    it('does not prevent default with ctrlKey', () => {
        const { el, sc } = make();
        new Scrollbar({ element: el, mode: 'simulated' });
        expect(wheel(sc, { deltaY: 100, ctrlKey: true })).not.toHaveBeenCalled();
    });
    it('does not prevent default at the limit', () => {
        const { el, sc, pos } = make();
        new Scrollbar({ element: el, mode: 'simulated' });
        pos.top = 800;
        expect(wheel(sc, { deltaY: 100 })).not.toHaveBeenCalled();
    });
    it('does not prevent default with reduced motion', () => {
        window.matchMedia = (q) => ({ matches: q.includes('prefers-reduced-motion') });
        const { el, sc } = make();
        new Scrollbar({ element: el, mode: 'simulated' });
        expect(wheel(sc, { deltaY: 100 })).not.toHaveBeenCalled();
    });
    it('axis y ignores deltaX', () => {
        const { el, sc, pos } = make();
        new Scrollbar({ element: el, mode: 'simulated', axis: 'y' });
        expect(wheel(sc, { deltaX: 100 })).not.toHaveBeenCalled();
        flush();
        expect(pos.left).toBe(0);
    });
    it('axis both scrolls x too', () => {
        const { el, sc, pos } = make();
        new Scrollbar({ element: el, mode: 'simulated', axis: 'both' });
        wheel(sc, { deltaX: 100 });
        flush();
        expect(pos.left).toBeGreaterThan(0);
    });
    it('invalid delta never produces NaN', () => {
        const { el, sc, pos } = make();
        new Scrollbar({ element: el, mode: 'simulated' });
        const e = new WheelEvent('wheel', { cancelable: true });
        Object.defineProperty(e, 'deltaY', { value: NaN });
        sc.dispatchEvent(e);
        flush();
        expect(Number.isNaN(pos.top)).toBe(false);
        expect(pos.top).toBe(0);
    });
    it('reseeds the target from the real position when idle', () => {
        const { el, sc, pos } = make();
        new Scrollbar({ element: el, mode: 'simulated' });
        wheel(sc, { deltaY: 100 });
        flush();
        pos.top = 500;
        wheel(sc, { deltaY: 100 });
        flush();
        expect(pos.top).toBeCloseTo(600, 0);
    });
    it('update({ lerp }) takes effect', () => {
        const { el, sc, pos } = make();
        const sb = new Scrollbar({ element: el, mode: 'simulated' });
        sb.update({ lerp: 1 });
        wheel(sc, { deltaY: 100 });
        flush(1);
        expect(pos.top).toBe(100);
    });
    it('destroy cancels the frame and removes the wheel listener', () => {
        const { el, sc, pos } = make();
        const sb = new Scrollbar({ element: el, mode: 'simulated' });
        wheel(sc, { deltaY: 100 });
        const before = pos.top;
        sb.destroy();
        expect(cancelAnimationFrame).toHaveBeenCalled();
        flush();
        expect(pos.top).toBe(before);
        expect(wheel(sc, { deltaY: 100 })).not.toHaveBeenCalled();
    });
    it('disable cancels the frame and removes the wheel listener', () => {
        const { el, sc } = make();
        const sb = new Scrollbar({ element: el, mode: 'simulated' });
        wheel(sc, { deltaY: 100 });
        sb.disable();
        expect(queue.size).toBe(0);
        expect(wheel(sc, { deltaY: 100 })).not.toHaveBeenCalled();
    });
    it('native -> simulated -> native leaves one listener set and one track', () => {
        const { el, sc } = make();
        const add = vi.spyOn(sc, 'addEventListener');
        const rm = vi.spyOn(sc, 'removeEventListener');
        const sb = new Scrollbar({ element: el });
        expect(wheel(sc, { deltaY: 100 })).not.toHaveBeenCalled();
        sb.update({ mode: 'simulated' });
        expect(tracks(el)).toBe(1);
        expect(wheel(sc, { deltaY: 100 })).toHaveBeenCalled();
        flush(1);
        sb.update({ mode: 'native' });
        expect(queue.size).toBe(0);
        expect(tracks(el)).toBe(1);
        expect(wheel(sc, { deltaY: 100 })).not.toHaveBeenCalled();
        const wheelAdds = add.mock.calls.filter((c) => c[0] === 'wheel').length;
        const wheelRms = rm.mock.calls.filter((c) => c[0] === 'wheel').length;
        expect(wheelAdds).toBe(1);
        expect(wheelRms).toBeGreaterThanOrEqual(wheelAdds);
        const scrollAdds = add.mock.calls.filter((c) => c[0] === 'scroll').length;
        const scrollRms = rm.mock.calls.filter((c) => c[0] === 'scroll').length;
        expect(scrollAdds - scrollRms).toBe(1);
    });
});

describe('scrollTo', () => {
    it('sets position immediately in native mode', () => {
        const { el, pos } = make();
        new Scrollbar({ element: el }).scrollTo({ y: 300 });
        expect(pos.top).toBe(300);
    });
    it('clamps to the max and min', () => {
        const { el, pos } = make();
        const sb = new Scrollbar({ element: el });
        sb.scrollTo({ y: 99999 });
        expect(pos.top).toBe(800);
        sb.scrollTo({ y: -50 });
        expect(pos.top).toBe(0);
    });
    it('leaves an undefined axis alone and ignores NaN', () => {
        const { el, pos } = make();
        const sb = new Scrollbar({ element: el, axis: 'both' });
        pos.left = 40;
        sb.scrollTo({ y: 100, x: NaN });
        expect(pos.left).toBe(40);
        expect(pos.top).toBe(100);
    });
    it('works in css mode', () => {
        const { el, pos } = make();
        new Scrollbar({ element: el, mode: 'css' }).scrollTo({ y: 120 });
        expect(pos.top).toBe(120);
    });
    it('smooth animates with the lerp loop in non-simulated modes', () => {
        const { el, pos } = make();
        new Scrollbar({ element: el }).scrollTo({ y: 300 }, true);
        expect(pos.top).toBe(0);
        flush();
        expect(pos.top).toBeCloseTo(300, 0);
        expect(queue.size).toBe(0);
    });
    it('is a no-op after destroy', () => {
        const { el, pos } = make();
        const sb = new Scrollbar({ element: el });
        sb.destroy();
        sb.scrollTo({ y: 300 });
        expect(pos.top).toBe(0);
    });
    it('smooth scrollTo is cancelled by destroy', () => {
        const { el, pos } = make();
        const sb = new Scrollbar({ element: el, mode: 'css' });
        sb.scrollTo({ y: 300 }, true);
        sb.destroy();
        flush();
        expect(pos.top).toBe(0);
    });
});

describe('animation robustness', () => {
    it('terminates when content shrinks mid-animation', () => {
        const { el, sc, pos } = make();
        new Scrollbar({ element: el, mode: 'simulated' });
        wheel(sc, { deltaY: 700 });
        flush(3);
        mockLayout(sc, { clientHeight: 200, scrollHeight: 400, clientWidth: 100, scrollWidth: 500 });
        // seam-level clamp like a browser would do
        Object.defineProperty(sc, 'scrollTop', { configurable: true, get: () => pos.top, set: (v) => { pos.top = Math.min(200, v); } });
        flush(100);
        expect(queue.size).toBe(0);
        expect(pos.top).toBe(200);
    });
    it('drag start cancels the animation and the position follows the drag', () => {
        const { el, sc, pos } = make();
        new Scrollbar({ element: el, mode: 'simulated' });
        wheel(sc, { deltaY: 500 });
        flush(2);
        el.querySelector('.c--scrollbar-a__overlay__item').dispatchEvent(new Event('pointerdown', { cancelable: true }));
        expect(queue.size).toBe(0);
        const at = pos.top;
        flush();
        expect(pos.top).toBe(at);
        document.dispatchEvent(new Event('pointerup'));
    });
    it('an external scroll during animation is not yanked back', () => {
        const { el, sc, pos } = make();
        new Scrollbar({ element: el, mode: 'simulated' });
        wheel(sc, { deltaY: 500 });
        flush(2);
        pos.top = 700;
        sc.dispatchEvent(new Event('scroll'));
        expect(queue.size).toBe(0);
        flush();
        expect(pos.top).toBe(700);
        wheel(sc, { deltaY: 50 });
        flush();
        expect(pos.top).toBeCloseTo(750, 0);
    });
    it('its own writes are not mistaken for external scrolls', () => {
        const { el, sc, pos } = make();
        new Scrollbar({ element: el, mode: 'simulated' });
        wheel(sc, { deltaY: 500 });
        for (let i = 0; i < 3; i++) { flush(1); sc.dispatchEvent(new Event('scroll')); }
        flush();
        expect(pos.top).toBeCloseTo(500, 0);
    });
    it('scrollTo after disable, destroy, and on an inert instance does nothing', () => {
        const a = make();
        const sb = new Scrollbar({ element: a.el });
        sb.disable();
        sb.scrollTo({ y: 300 });
        sb.scrollTo({ y: 300 }, true);
        expect(a.pos.top).toBe(0);
        expect(queue.size).toBe(0);
        sb.destroy();
        sb.scrollTo({ y: 300 }, true);
        expect(queue.size).toBe(0);
        window.matchMedia = () => ({ matches: true });
        const b = make();
        const inert = new Scrollbar({ element: b.el });
        inert.scrollTo({ y: 300 });
        inert.scrollTo({ y: 300 }, true);
        expect(b.pos.top).toBe(0);
        expect(queue.size).toBe(0);
    });
});

describe('container writes bypass scroll-behavior: smooth', () => {
    // A scroller with Element.scrollTo (jsdom has none): records the options and writes the position.
    const withScrollTo = () => {
        const m = make();
        m.sc.scrollTo = vi.fn((o) => {
            if (o.top !== undefined) m.pos.top = o.top;
            if (o.left !== undefined) m.pos.left = o.left;
        });
        return m;
    };
    it('scrollTo (not smooth) writes with behavior instant', () => {
        const { el, sc, pos } = withScrollTo();
        const sb = new Scrollbar({ element: el, axis: 'both' });
        sb.scrollTo({ y: 300, x: 50 });
        expect(sc.scrollTo).toHaveBeenCalledWith({ top: 300, behavior: 'instant' });
        expect(sc.scrollTo).toHaveBeenCalledWith({ left: 50, behavior: 'instant' });
        expect(pos.top).toBe(300);
    });
    it('a simulated wheel tick writes with behavior instant', () => {
        const { el, sc, pos } = withScrollTo();
        new Scrollbar({ element: el, mode: 'simulated' });
        wheel(sc, { deltaY: 100 });
        flush();
        expect(sc.scrollTo).toHaveBeenCalled();
        sc.scrollTo.mock.calls.forEach(([o]) => expect(o.behavior).toBe('instant'));
        expect(pos.top).toBeCloseTo(100, 0);
    });
    it('a thumb drag writes with behavior instant', () => {
        const restoreTrack = mockTrackLength(200);
        const { el, sc, pos } = withScrollTo();
        new Scrollbar({ element: el });
        el.querySelector('.c--scrollbar-a__overlay__item').dispatchEvent(new MouseEvent('pointerdown', { clientY: 0, bubbles: true }));
        document.dispatchEvent(new MouseEvent('pointermove', { clientY: 80, buttons: 1, bubbles: true }));
        document.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
        expect(sc.scrollTo).toHaveBeenCalledWith({ top: 400, behavior: 'instant' });
        expect(pos.top).toBe(400);
        restoreTrack();
    });
    it('falls back to assigning scrollTop when the scroller has no scrollTo', () => {
        const { el, sc, pos } = make();
        expect(typeof sc.scrollTo).not.toBe('function');
        new Scrollbar({ element: el }).scrollTo({ y: 250 });
        expect(pos.top).toBe(250);
    });
});

describe('animation loop termination', () => {
    it('ends when the browser clamps below the target (fractional max scroll)', () => {
        const { el, sc, pos } = make();
        // integer layout says max 800, the browser can only reach 799.2 (fractional zoom/DPR)
        Object.defineProperty(sc, 'scrollTop', { configurable: true, get: () => pos.top, set: (v) => { pos.top = Math.min(799.2, v); } });
        new Scrollbar({ element: el, mode: 'simulated' });
        wheel(sc, { deltaY: 2000 });
        flush(1000);
        expect(queue.size).toBe(0);
        expect(pos.top).toBe(799.2);
        // the next wheel starts from the real position again
        pos.top = 0;
        wheel(sc, { deltaY: 100 });
        flush();
        expect(pos.top).toBeCloseTo(100, 0);
    });
});

describe('deltaMode', () => {
    it('page units (deltaMode 2) move by the visible size of the axis', () => {
        const { el, sc, pos } = make();
        const sb = new Scrollbar({ element: el, mode: 'simulated', axis: 'both', lerp: 1 });
        wheel(sc, { deltaY: 1, deltaMode: 2 });
        flush();
        expect(pos.top).toBe(200);
        wheel(sc, { deltaX: 1, deltaMode: 2 });
        flush();
        expect(pos.left).toBe(100);
        sb.destroy();
    });
    it('line units (deltaMode 1) stay at 40px per line', () => {
        const { el, sc, pos } = make();
        new Scrollbar({ element: el, mode: 'simulated', lerp: 1 });
        wheel(sc, { deltaY: 2, deltaMode: 1 });
        flush();
        expect(pos.top).toBe(80);
    });
});
