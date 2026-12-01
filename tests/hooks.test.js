import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Scrollbar from '../src/js/core/Scrollbar.js';
import { mockLayout, mockPage, mockTrackLength } from './helpers.js';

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
        const thumb = () => el.querySelector('.c--scrollbar-a__track--y .c--scrollbar-a__thumb');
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
