import { vi } from 'vitest';

const define = (el, prop, value) =>
    Object.defineProperty(el, prop, { configurable: true, get: () => value });

export const mockLayout = (el, { clientHeight = 0, scrollHeight = 0, clientWidth = 0, scrollWidth = 0 } = {}) => {
    define(el, 'clientHeight', clientHeight);
    define(el, 'scrollHeight', scrollHeight);
    define(el, 'clientWidth', clientWidth);
    define(el, 'scrollWidth', scrollWidth);
};

// Patches clientHeight/clientWidth for track elements (those with .scrollbar__wrapper). `len` may be a number or a
// function (trackElement) => number. Returns a restore fn.
export const mockTrackLength = (len) => {
    const proto = HTMLElement.prototype;
    const saved = {};
    ['clientHeight', 'clientWidth'].forEach((p) => {
        saved[p] = Object.getOwnPropertyDescriptor(proto, p);
        Object.defineProperty(proto, p, {
            configurable: true,
            get() {
                return this.classList?.contains('scrollbar__wrapper') ? (typeof len === 'function' ? len(this) : len) : saved[p] ? saved[p].get.call(this) : 0;
            },
        });
    });
    return () => {
        ['clientHeight', 'clientWidth'].forEach((p) => {
            if (saved[p]) Object.defineProperty(proto, p, saved[p]);
            else delete proto[p];
        });
    };
};

// Mocks the page scroller: documentElement as document.scrollingElement with fake layout and a
// window.scrollTo that writes the position. Returns { pos, restore }.
export const mockPage = ({ clientHeight = 200, scrollHeight = 1000, clientWidth = 100, scrollWidth = 500 } = {}) => {
    const root = document.documentElement;
    mockLayout(root, { clientHeight, scrollHeight, clientWidth, scrollWidth });
    const pos = { top: 0, left: 0 };
    Object.defineProperty(root, 'scrollTop', { configurable: true, get: () => pos.top });
    Object.defineProperty(root, 'scrollLeft', { configurable: true, get: () => pos.left });
    Object.defineProperty(document, 'scrollingElement', { configurable: true, get: () => root });
    const scrollTo = vi.fn((o) => {
        if (o.top !== undefined) pos.top = o.top;
        if (o.left !== undefined) pos.left = o.left;
    });
    window.scrollTo = scrollTo;
    const restore = () => {
        ['clientHeight', 'scrollHeight', 'clientWidth', 'scrollWidth', 'scrollTop', 'scrollLeft'].forEach((p) => delete root[p]);
        delete document.scrollingElement;
        delete window.scrollTo;
    };
    return { pos, scrollTo, restore };
};

// jsdom has no CSS.escape: installs a minimal one (escapes every char outside [A-Za-z0-9_-]) for tests of the escape
// path. Returns a restore fn.
export const installCssEscape = () => {
    const had = Object.prototype.hasOwnProperty.call(globalThis, 'CSS');
    const prev = globalThis.CSS;
    globalThis.CSS = { escape: (s) => String(s).replace(/[^A-Za-z0-9_-]/g, (c) => `\\${c}`) };
    return () => {
        if (had) globalThis.CSS = prev;
        else delete globalThis.CSS;
    };
};
