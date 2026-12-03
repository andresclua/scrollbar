import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import Scrollbar from '../src/js/core/Scrollbar.js';
import { mockLayout, mockPage, mockTrackLength } from './helpers.js';
import { specificity, cmp } from './helpers-css.js';

let restore;
const make = (layout = { clientHeight: 200, scrollHeight: 1000, clientWidth: 200, scrollWidth: 1000 }) => {
    document.body.innerHTML =
        '<div id="a" class="scrollbar"><div class="scrollbar__content"></div></div>';
    const el = document.getElementById('a');
    mockLayout(el.querySelector('.scrollbar__content'), layout);
    return el;
};
const baseCss = () => document.head.querySelector('style[data-scrollbar-base]').textContent;

beforeEach(() => { restore = mockTrackLength(200); });
afterEach(() => { restore(); document.head.innerHTML = ''; document.body.innerHTML = ''; });

describe('style hooks', () => {
    it('exposes style, autoHide and CSS variables on the container', () => {
        const el = make();
        new Scrollbar({ element: el, style: 'tertiary', autoHide: true, width: 12, thumbColor: '#f00', trackColor: '#00f' });
        expect(el.hasAttribute('data-scrollbar-init')).toBe(true);
        expect(el.classList.contains('scrollbar--tertiary')).toBe(true);
        expect(el.classList.contains('scrollbar--secondary')).toBe(false);
        expect(el.dataset.scrollbarAutohide).toBe('true');
        expect(el.style.getPropertyValue('--scrollbar-width')).toBe('12px');
        expect(el.style.getPropertyValue('--scrollbar-thumb')).toBe('#f00');
        expect(el.style.getPropertyValue('--scrollbar-track')).toBe('#00f');
    });
    it('does not set colors when null and no autoHide attribute by default', () => {
        const el = make();
        new Scrollbar({ element: el });
        expect(el.style.getPropertyValue('--scrollbar-thumb')).toBe('');
        expect(el.style.getPropertyValue('--scrollbar-track')).toBe('');
        expect(el.hasAttribute('data-scrollbar-autohide')).toBe(false);
        expect(el.hasAttribute('data-scrollbar-init')).toBe(true);
        expect(el.classList.contains('scrollbar--secondary') || el.classList.contains('scrollbar--tertiary')).toBe(false);
    });
    it('cleans hooks on destroy and refreshes them on update', () => {
        const el = make();
        const sb = new Scrollbar({ element: el, thumbColor: '#f00' });
        sb.update({ thumbColor: null, width: 4, style: 'secondary' });
        expect(el.style.getPropertyValue('--scrollbar-thumb')).toBe('');
        expect(el.style.getPropertyValue('--scrollbar-width')).toBe('4px');
        expect(el.classList.contains('scrollbar--secondary')).toBe(true);
        sb.destroy();
        expect(el.style.getPropertyValue('--scrollbar-width')).toBe('');
        expect(el.hasAttribute('data-scrollbar-init')).toBe(false);
        expect(el.classList.contains('scrollbar--secondary')).toBe(false);
        expect(el.classList.contains('scrollbar')).toBe(true);
    });
    it('also exposes them in css mode', () => {
        const el = make();
        new Scrollbar({ element: el, mode: 'css', width: 10 });
        expect(el.style.getPropertyValue('--scrollbar-width')).toBe('10px');
    });
    it('base style sets touch-action none on thumbs', () => {
        new Scrollbar({ element: make() });
        expect(baseCss()).toContain('touch-action:none');
    });
});

describe('injected base style cascade (the library owns .scrollbar__wrapper)', () => {
    // Rules of the injected sheet as [selector, body] pairs.
    const rules = () => [...baseCss().matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1], m[2]]);
    const find = (sel, prop) => rules().find(([s, b]) => s === sel && b.includes(prop));
    const O = '.scrollbar__wrapper';
    // Every rule is tied to the host's init marker through :where(), at zero extra specificity.
    const H = ':where([data-scrollbar-init])>';
    it('positions wrappers by axis modifier and the corner inset outranks the plain axis rule', () => {
        new Scrollbar({ element: make() });
        expect(find(`${H}${O}--y`, 'top:0') && find(`${H}${O}--x`, 'left:0')).toBeTruthy();
        ['y', 'x'].forEach((a) => {
            const plain = `${H}${O}--${a}`;
            expect(specificity(plain), a).toEqual([0, 1, 0]);
            const inset = `[data-scrollbar-both]>${O}--${a}`;
            expect(find(inset, 'calc('), a).toBeTruthy();
            expect(cmp(specificity(inset), specificity(plain)), a).toBeGreaterThan(0);
        });
    });
    it('the page rule (position:fixed) follows the base absolute position in source order, both at (0,1,0)', () => {
        new Scrollbar({ element: make() });
        expect(specificity(`${H}${O}`)).toEqual([0, 1, 0]);
        expect(specificity(`${H}${O}--page`)).toEqual([0, 1, 0]);
        expect(find(`${H}${O}`, 'position:absolute')).toBeTruthy();
        expect(find(`${H}${O}--page`, 'position:fixed')).toBeTruthy();
        const css = baseCss();
        expect(css.indexOf(`${H}${O}--page{`)).toBeGreaterThan(css.indexOf(`${H}${O}{position:absolute`));
    });
    it('the item is positioned and sized per axis, with touch-action none on the item only', () => {
        new Scrollbar({ element: make() });
        const ITEM = `:where([data-scrollbar-init]>${O})>.scrollbar__item`;
        expect(find(ITEM, 'touch-action:none')).toBeTruthy();
        expect(find(ITEM, 'position:absolute;top:0;left:0')).toBeTruthy();
        expect(specificity(ITEM)).toEqual([0, 1, 0]);
        expect(find(`${H}${O}--y .scrollbar__item`, 'width:100%')).toBeTruthy();
        expect(find(`${H}${O}--x .scrollbar__item`, 'height:100%')).toBeTruthy();
        // the per-axis size rules keep their (0,2,0)
        expect(specificity(`${H}${O}--y .scrollbar__item`)).toEqual([0, 2, 0]);
        expect(specificity(`${H}${O}--x .scrollbar__item`)).toEqual([0, 2, 0]);
        expect(baseCss().match(/touch-action/g)).toHaveLength(1);
    });
    it('the thumb positioning rule stays at (0,1,0), as in 2.0, so a project rule with one parent class wins in any order', () => {
        const el = make();
        el.classList.add('my-list');
        new Scrollbar({ element: el });
        const pos = rules().filter(([, b]) => /(^|;)left:0/.test(b) && b.includes('position:absolute')).map(([s]) => s).filter((s) => s.includes('scrollbar__item'));
        expect(pos).toHaveLength(1);
        expect(specificity(pos[0])).toEqual([0, 1, 0]);
        const project = '.my-list .scrollbar__item';
        const thumb = el.querySelector('.scrollbar__wrapper--y .scrollbar__item');
        expect(thumb.matches(pos[0]) && thumb.matches(project)).toBe(true);
        // Strictly greater specificity: the project rule wins whether it loads before or after the injected <style>.
        expect(cmp(specificity(project), specificity(pos[0]))).toBeGreaterThan(0);
        for (const before of [true, false]) {
            const s = document.createElement('style');
            s.textContent = `${project}{left:2px}`;
            const base = document.head.querySelector('style[data-scrollbar-base]');
            before ? document.head.insertBefore(s, base) : document.head.append(s);
            expect(getComputedStyle(thumb).left, before ? 'project first' : 'project last').toBe('2px');
            s.remove();
        }
    });
    it('no injected rule matches a bare project .scrollbar (only the :where() layout may)', () => {
        new Scrollbar({ element: make(), axis: 'both' });
        const own = document.createElement('div');
        own.className = 'scrollbar';
        document.body.append(own);
        for (const [sel] of rules()) {
            expect(own.matches(sel), `bare .scrollbar matched by ${sel}`).toBe(false);
        }
        own.remove();
    });
    it('page wrappers match the absolute and the fixed rule, the fixed one coming later', () => {
        const page = mockPage();
        document.body.innerHTML = '';
        const sb = new Scrollbar({ element: document.body, axis: 'y' });
        const o = document.body.querySelector(`:scope > ${O}--page`);
        expect(o.classList.contains('scrollbar__wrapper--y')).toBe(true);
        expect(o.matches(`${H}${O}`) && o.matches(`${H}${O}--page`)).toBe(true);
        sb.destroy();
        page.restore();
    });
});

describe('corner-free tracks', () => {
    it('sets data-scrollbar-both when both tracks are visible', () => {
        const el = make();
        new Scrollbar({ element: el, axis: 'both' });
        expect(el.getAttribute('data-scrollbar-both')).toBe('true');
        expect(baseCss()).toContain('[data-scrollbar-both]');
    });
    it('removes it when one axis has no overflow, and on destroy', () => {
        const el = make({ clientHeight: 200, scrollHeight: 1000, clientWidth: 200, scrollWidth: 200 });
        const sb = new Scrollbar({ element: el, axis: 'both' });
        expect(el.hasAttribute('data-scrollbar-both')).toBe(false);
        mockLayout(el.querySelector('.scrollbar__content'), { clientHeight: 200, scrollHeight: 1000, clientWidth: 200, scrollWidth: 900 });
        sb.update();
        expect(el.getAttribute('data-scrollbar-both')).toBe('true');
        sb.destroy();
        expect(el.hasAttribute('data-scrollbar-both')).toBe(false);
    });
    it('is never set for a single axis', () => {
        const el = make();
        new Scrollbar({ element: el, axis: 'y' });
        expect(el.hasAttribute('data-scrollbar-both')).toBe(false);
    });
    it('works in page mode', () => {
        const page = mockPage();
        document.body.innerHTML = '';
        const sb = new Scrollbar({ element: document.body, axis: 'both' });
        expect(document.body.getAttribute('data-scrollbar-both')).toBe('true');
        sb.destroy();
        expect(document.body.hasAttribute('data-scrollbar-both')).toBe(false);
        page.restore();
    });
});

describe('page mode instant scroll', () => {
    it('writes with behavior instant', () => {
        const page = mockPage();
        document.body.innerHTML = '';
        const sb = new Scrollbar({ element: document.body });
        sb.scrollTo({ y: 300 });
        expect(page.scrollTo).toHaveBeenCalledWith({ top: 300, behavior: 'instant' });
        page.restore();
    });
});

describe('thumb geometry vs corner inset', () => {
    const inset = (track) => (track.parentElement.getAttribute('data-scrollbar-both') === 'true' ? 188 : 200);
    it('measures tracks after the inset is applied and re-measures when it is removed', () => {
        restore();
        restore = mockTrackLength(inset);
        const el = make({ clientHeight: 200, scrollHeight: 1000, clientWidth: 200, scrollWidth: 1000 });
        const content = el.querySelector('.scrollbar__content');
        Object.defineProperty(content, 'scrollTop', { configurable: true, writable: true, value: 800 });
        const sb = new Scrollbar({ element: el, axis: 'both' });
        const thumb = () => el.querySelector('.scrollbar__wrapper--y .scrollbar__item');
        const fit = (len) => {
            const ts = parseFloat(thumb().style.height);
            const off = parseFloat(/translateY\(([-\d.]+)px\)/.exec(thumb().style.transform)[1]);
            expect(ts + off).toBeLessThanOrEqual(len + 0.001);
            return ts + off;
        };
        expect(fit(188)).toBeCloseTo(188, 3);
        mockLayout(content, { clientHeight: 200, scrollHeight: 1000, clientWidth: 200, scrollWidth: 200 });
        sb.update();
        expect(el.hasAttribute('data-scrollbar-both')).toBe(false);
        expect(fit(200)).toBeCloseTo(200, 3);
    });
});

describe('style option validation', () => {
    let warn;
    beforeEach(() => { warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
    afterEach(() => warn.mockRestore());
    const RENAMED = { pill: 'primary', thin: 'secondary', rail: 'tertiary' };
    it.each(Object.entries(RENAMED))('a 2.0 value (%s) warns once per call and names the 3.0 replacement (%s)', (old, now) => {
        const sb = new Scrollbar({ element: make(), style: old });
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0][0]).toContain(`"${old}"`);
        expect(warn.mock.calls[0][0]).toContain(`"${now}"`);
        sb.update({ style: old });
        expect(warn).toHaveBeenCalledTimes(2);
        expect(warn.mock.calls[1][0]).toContain(`"${now}"`);
    });
    it('an arbitrary unknown value warns once per call', () => {
        const sb = new Scrollbar({ element: make(), style: 'fancy' });
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0][0]).toContain('"fancy"');
        sb.update({ style: 'fancy' });
        expect(warn).toHaveBeenCalledTimes(2);
    });
    it('the three valid values (and an update without style) never warn', () => {
        for (const style of ['primary', 'secondary', 'tertiary']) {
            const sb = new Scrollbar({ element: make(), style });
            sb.update({ style });
            sb.update({ width: 6 });
            sb.destroy();
        }
        new Scrollbar({ element: make() }).update({});
        expect(warn).not.toHaveBeenCalled();
    });
    it('a 2.0 value is not an alias: the instance still renders as primary', () => {
        const el = make();
        const sb = new Scrollbar({ element: el, style: 'thin' });
        expect(el.classList.contains('scrollbar--secondary') || el.classList.contains('scrollbar--tertiary')).toBe(false);
        sb.update({ mode: 'css' });
        expect(el.querySelector('.scrollbar__content').style.scrollbarWidth).toBe('auto');
        sb.update({ style: 'rail' });
        expect(el.classList.contains('scrollbar--tertiary')).toBe(false);
    });
});

describe('injected positioning is tied to the library\'s own tracks', () => {
    const rules = () => [...baseCss().matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1], m[2]]);
    const LAYOUT = /(^|;)(position|top|right|bottom|left|width|height|z-index):/;
    const layoutRules = () => rules().filter(([, b]) => LAYOUT.test(b));
    const foreign = () => {
        const f = document.createElement('div');
        f.innerHTML = '<div class="scrollbar__wrapper scrollbar__wrapper--y scrollbar__wrapper--x scrollbar__wrapper--page"><div class="scrollbar__item"></div></div>';
        document.body.append(f);
        const w = f.firstElementChild;
        return { w, item: w.firstElementChild };
    };
    const matched = (el) => layoutRules().filter(([s]) => el.matches(s)).map(([s]) => s);
    it('a foreign .scrollbar__wrapper / .scrollbar__item outside any instance gets none of the injected declarations', () => {
        new Scrollbar({ element: make(), axis: 'both' });
        const { w, item } = foreign();
        expect(layoutRules().length).toBeGreaterThan(5);
        expect(matched(w)).toEqual([]);
        expect(matched(item)).toEqual([]);
        expect(getComputedStyle(w).position).not.toBe('absolute');
        expect(getComputedStyle(item).position).not.toBe('absolute');
    });
    it('the library\'s own container tracks still get position and size', () => {
        const el = make();
        new Scrollbar({ element: el, axis: 'both' });
        foreign();
        const y = el.querySelector(':scope > .scrollbar__wrapper--y');
        const x = el.querySelector(':scope > .scrollbar__wrapper--x');
        expect(getComputedStyle(y).position).toBe('absolute');
        expect(getComputedStyle(y).top).toBe('0px');
        expect(getComputedStyle(x).left).toBe('0px');
        expect(getComputedStyle(y.firstElementChild).position).toBe('absolute');
        expect(getComputedStyle(y.firstElementChild).width).toBe('100%');
        expect(getComputedStyle(x.firstElementChild).height).toBe('100%');
    });
    it('the library\'s own page tracks still get position:fixed and size', () => {
        const page = mockPage();
        document.body.innerHTML = '';
        const sb = new Scrollbar({ element: document.body, axis: 'both' });
        const y = document.body.querySelector(':scope > .scrollbar__wrapper--y');
        foreign();
        expect(getComputedStyle(y).position).toBe('fixed');
        expect(getComputedStyle(y).zIndex).toBe('2147483000');
        expect(getComputedStyle(y.firstElementChild).width).toBe('100%');
        sb.destroy();
        page.restore();
    });
});
