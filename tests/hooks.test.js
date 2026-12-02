import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Scrollbar from '../src/js/core/Scrollbar.js';
import { mockLayout, mockPage, mockTrackLength } from './helpers.js';
import { specificity, cmp } from './helpers-css.js';

let restore;
const make = (layout = { clientHeight: 200, scrollHeight: 1000, clientWidth: 200, scrollWidth: 1000 }) => {
    document.body.innerHTML =
        '<div id="a" class="c--scrollbar-a"><div class="c--scrollbar-a__content"></div></div>';
    const el = document.getElementById('a');
    mockLayout(el.querySelector('.c--scrollbar-a__content'), layout);
    return el;
};
const baseCss = () => document.head.querySelector('style[data-scrollbar-base]').textContent;

beforeEach(() => { restore = mockTrackLength(200); });
afterEach(() => { restore(); document.head.innerHTML = ''; document.body.innerHTML = ''; });

describe('style hooks', () => {
    it('exposes style, autoHide and CSS variables on the container', () => {
        const el = make();
        new Scrollbar({ element: el, style: 'rail', autoHide: true, width: 12, thumbColor: '#f00', trackColor: '#00f' });
        expect(el.dataset.scrollbarStyle).toBe('rail');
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
        expect(el.dataset.scrollbarStyle).toBe('pill');
    });
    it('cleans hooks on destroy and refreshes them on update', () => {
        const el = make();
        const sb = new Scrollbar({ element: el, thumbColor: '#f00' });
        sb.update({ thumbColor: null, width: 4, style: 'thin' });
        expect(el.style.getPropertyValue('--scrollbar-thumb')).toBe('');
        expect(el.style.getPropertyValue('--scrollbar-width')).toBe('4px');
        expect(el.dataset.scrollbarStyle).toBe('thin');
        sb.destroy();
        expect(el.style.getPropertyValue('--scrollbar-width')).toBe('');
        expect(el.hasAttribute('data-scrollbar-style')).toBe(false);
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

describe('injected base style cascade (overlay selectors carry the axis attribute)', () => {
    // Rules of the injected sheet as [selector, body] pairs.
    const rules = () => [...baseCss().matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1], m[2]]);
    const find = (sel, prop) => rules().find(([s, b]) => s === sel && b.includes(prop));
    const O = '.c--scrollbar-a__overlay';
    it('positions overlays by axis attribute and the corner inset outranks the plain axis rule', () => {
        new Scrollbar({ element: make() });
        const y = find(`${O}[data-scrollbar-axis='y']`, 'top:0');
        const x = find(`${O}[data-scrollbar-axis='x']`, 'left:0');
        expect(y && x).toBeTruthy();
        ['y', 'x'].forEach((a) => {
            const plain = `${O}[data-scrollbar-axis='${a}']`;
            const inset = `[data-scrollbar-both]>${plain}`;
            expect(find(inset, 'calc('), a).toBeTruthy();
            expect(cmp(specificity(inset), specificity(plain)), a).toBeGreaterThan(0);
        });
    });
    // The plain position rules are tied to the axis attribute with :where(): same specificity as before, but they only
    // match the library's own overlays and items.
    const ABS = `${O}:where([data-scrollbar-axis])`;
    const ITEM = `:where(${O}[data-scrollbar-axis])>${O}__item`;
    it('the page rule (position:fixed) outranks the base absolute position, which keeps its (0,1,0) specificity', () => {
        new Scrollbar({ element: make() });
        expect(specificity(ABS)).toEqual(specificity(O));
        expect(specificity(ABS)).toEqual([0, 1, 0]);
        expect(cmp(specificity(`${O}[data-scrollbar-page]`), specificity(ABS))).toBeGreaterThan(0);
        expect(find(`${O}[data-scrollbar-page]`, 'position:fixed')).toBeTruthy();
        expect(find(ABS, 'position:absolute')).toBeTruthy();
    });
    it('the item is positioned and sized per axis, with touch-action none on the item only', () => {
        new Scrollbar({ element: make() });
        expect(specificity(ITEM)).toEqual([0, 1, 0]);
        expect(find(ITEM, 'touch-action:none')).toBeTruthy();
        expect(find(ITEM, 'position:absolute;top:0;left:0')).toBeTruthy();
        expect(find(`${O}[data-scrollbar-axis='y'] ${O}__item`, 'width:100%')).toBeTruthy();
        expect(find(`${O}[data-scrollbar-axis='x'] ${O}__item`, 'height:100%')).toBeTruthy();
        expect(baseCss().match(/touch-action/g)).toHaveLength(1);
    });
    it('does not position a project __overlay (or its __overlay__item) that has no axis attribute; library ones are matched', () => {
        const host = make();
        new Scrollbar({ element: host, axis: 'both' });
        const positioning = rules().filter(([, b]) => /position:(absolute|fixed)/.test(b)).map(([s]) => s);
        expect(positioning.length).toBeGreaterThanOrEqual(3);
        const own = document.createElement('div');
        own.className = 'c--scrollbar-a__overlay';
        const ownItem = document.createElement('div');
        ownItem.className = 'c--scrollbar-a__overlay__item';
        own.append(ownItem);
        document.body.append(own);
        for (const sel of positioning) {
            expect(own.matches(sel), `project overlay matched by ${sel}`).toBe(false);
            expect(ownItem.matches(sel), `project item matched by ${sel}`).toBe(false);
        }
        const mine = [...host.querySelectorAll(':scope > .c--scrollbar-a__overlay')];
        expect(mine).toHaveLength(2);
        for (const o of mine) {
            expect(positioning.some((s) => o.matches(s)), 'library overlay is positioned').toBe(true);
            expect(positioning.some((s) => o.firstElementChild.matches(s)), 'library item is positioned').toBe(true);
        }
        own.remove();
    });
    it('page overlays match both the absolute and the fixed rule, the fixed one outranking', () => {
        const page = mockPage();
        document.body.innerHTML = '';
        const sb = new Scrollbar({ element: document.body, axis: 'y' });
        const o = document.body.querySelector(':scope > .c--scrollbar-a__overlay[data-scrollbar-page]');
        expect(o.matches(ABS) && o.matches(`${O}[data-scrollbar-page]`)).toBe(true);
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
        mockLayout(el.querySelector('.c--scrollbar-a__content'), { clientHeight: 200, scrollHeight: 1000, clientWidth: 200, scrollWidth: 900 });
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
        const content = el.querySelector('.c--scrollbar-a__content');
        Object.defineProperty(content, 'scrollTop', { configurable: true, writable: true, value: 800 });
        const sb = new Scrollbar({ element: el, axis: 'both' });
        const thumb = () => el.querySelector('.c--scrollbar-a__overlay[data-scrollbar-axis="y"] .c--scrollbar-a__overlay__item');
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
