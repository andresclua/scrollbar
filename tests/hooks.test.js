import { describe, it, expect, beforeEach, afterEach } from 'vitest';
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
    it('positions wrappers by axis modifier and the corner inset outranks the plain axis rule', () => {
        new Scrollbar({ element: make() });
        expect(find(`${O}--y`, 'top:0') && find(`${O}--x`, 'left:0')).toBeTruthy();
        ['y', 'x'].forEach((a) => {
            const plain = `${O}--${a}`;
            const inset = `[data-scrollbar-both]>${plain}`;
            expect(find(inset, 'calc('), a).toBeTruthy();
            expect(cmp(specificity(inset), specificity(plain)), a).toBeGreaterThan(0);
        });
    });
    it('the page rule (position:fixed) follows the base absolute position in source order, both at (0,1,0)', () => {
        new Scrollbar({ element: make() });
        expect(specificity(O)).toEqual([0, 1, 0]);
        expect(specificity(`${O}--page`)).toEqual([0, 1, 0]);
        expect(find(O, 'position:absolute')).toBeTruthy();
        expect(find(`${O}--page`, 'position:fixed')).toBeTruthy();
        const css = baseCss();
        expect(css.indexOf(`${O}--page{`)).toBeGreaterThan(css.indexOf(`${O}{position:absolute`));
    });
    it('the item is positioned and sized per axis, with touch-action none on the item only', () => {
        new Scrollbar({ element: make() });
        const ITEM = `:where(${O})>.scrollbar__item`;
        expect(find(ITEM, 'touch-action:none')).toBeTruthy();
        expect(find(ITEM, 'position:absolute;top:0;left:0')).toBeTruthy();
        expect(find(`${O}--y .scrollbar__item`, 'width:100%')).toBeTruthy();
        expect(find(`${O}--x .scrollbar__item`, 'height:100%')).toBeTruthy();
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
        expect(o.matches(O) && o.matches(`${O}--page`)).toBe(true);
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
