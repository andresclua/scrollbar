import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Scrollbar from '../src/js/core/Scrollbar.js';
import { mockLayout, mockPage, mockTrackLength } from './helpers.js';

let restore;
const make = (style) => {
    document.body.innerHTML = `<div id="a" class="c--scrollbar-a" style="${style}"><div class="c--scrollbar-a__content"></div></div>`;
    const el = document.getElementById('a');
    mockLayout(el.firstElementChild, { clientHeight: 200, scrollHeight: 1000 });
    return el;
};
const v = (el, k) => el.style.getPropertyValue(k);

beforeEach(() => { restore = mockTrackLength(200); });
afterEach(() => { restore(); document.head.innerHTML = ''; document.body.innerHTML = ''; document.body.removeAttribute('style'); });

describe("developer's inline CSS variables", () => {
    it('survive init when the options are null', () => {
        const el = make('--scrollbar-thumb:red;--scrollbar-track:blue;--scrollbar-width:3px');
        new Scrollbar({ element: el, width: null });
        expect(v(el, '--scrollbar-thumb')).toBe('red');
        expect(v(el, '--scrollbar-track')).toBe('blue');
        expect(v(el, '--scrollbar-width')).toBe('3px');
    });
    it('are restored when an option goes set -> null through update()', () => {
        const el = make('--scrollbar-thumb:red;--scrollbar-width:3px');
        const sb = new Scrollbar({ element: el });
        expect(v(el, '--scrollbar-width')).toBe('8px');
        sb.update({ thumbColor: 'green' });
        expect(v(el, '--scrollbar-thumb')).toBe('green');
        sb.update({ thumbColor: null, width: null });
        expect(v(el, '--scrollbar-thumb')).toBe('red');
        expect(v(el, '--scrollbar-width')).toBe('3px');
    });
    it('are restored on destroy and on disable', () => {
        const el = make('--scrollbar-thumb:red;--scrollbar-width:3px');
        const sb = new Scrollbar({ element: el, thumbColor: 'green', trackColor: 'pink' });
        sb.disable();
        expect(v(el, '--scrollbar-thumb')).toBe('red');
        expect(v(el, '--scrollbar-width')).toBe('3px');
        expect(v(el, '--scrollbar-track')).toBe('');
        sb.enable();
        expect(v(el, '--scrollbar-thumb')).toBe('green');
        sb.destroy();
        expect(v(el, '--scrollbar-thumb')).toBe('red');
        expect(v(el, '--scrollbar-width')).toBe('3px');
        expect(v(el, '--scrollbar-track')).toBe('');
    });
    it('a variable the developer changes while the option is null is left alone', () => {
        const el = make('--scrollbar-thumb:red');
        const sb = new Scrollbar({ element: el });
        el.style.setProperty('--scrollbar-thumb', 'orange');
        sb.update({ style: 'thin' });
        sb.destroy();
        expect(v(el, '--scrollbar-thumb')).toBe('orange');
    });
    it("survive on body's inline style in page mode", () => {
        const page = mockPage();
        document.body.innerHTML = '';
        document.body.style.setProperty('--scrollbar-thumb', 'red');
        const sb = new Scrollbar({ element: 'body' });
        expect(v(document.body, '--scrollbar-thumb')).toBe('red');
        sb.update({ thumbColor: 'green' });
        sb.destroy();
        expect(v(document.body, '--scrollbar-thumb')).toBe('red');
        page.restore();
    });
});
