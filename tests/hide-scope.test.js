import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Scrollbar from '../src/js/core/Scrollbar.js';
import { mockLayout, mockTrackLength } from './helpers.js';

// The selector of the injected rule that hides the native bar (scrollbar-width:none).
const hideSelector = () => {
    const css = document.head.querySelector('style[data-scrollbar-base="scrollbar"]').textContent;
    return /(?:^|\})([^{}]+)\{scrollbar-width:none\}/.exec(css)[1];
};
const hidden = (content) => content.matches(hideSelector());
const panel = (id, inner = '') =>
    `<div id="${id}" class="scrollbar"><div class="scrollbar__content">${inner}</div></div>`;
const content = (id) => document.querySelector(`#${id} > .scrollbar__content`);
const init = (id, o = {}) => {
    mockLayout(content(id), { clientHeight: 200, scrollHeight: 1000 });
    return new Scrollbar({ element: `#${id}`, ...o });
};

let restore;
beforeEach(() => { restore = mockTrackLength(200); });
afterEach(() => { restore(); document.head.innerHTML = ''; document.body.innerHTML = ''; });

describe('native bar hiding scope', () => {
    it('hides only the instantiated container: uninstantiated siblings keep their native bar', () => {
        document.body.innerHTML = panel('a') + panel('b') + panel('c');
        init('a');
        expect(hidden(content('a'))).toBe(true);
        expect(hidden(content('b'))).toBe(false);
        expect(hidden(content('c'))).toBe(false);
    });
    it('a nested uninstantiated container keeps its native bar', () => {
        document.body.innerHTML = panel('outer', panel('inner'));
        init('outer');
        expect(hidden(content('outer'))).toBe(true);
        expect(hidden(content('inner'))).toBe(false);
    });
    it('a nested instance in css mode keeps its own native bar', () => {
        document.body.innerHTML = panel('outer', panel('inner'));
        init('outer');
        init('inner', { mode: 'css' });
        expect(hidden(content('outer'))).toBe(true);
        expect(hidden(content('inner'))).toBe(false);
    });
    it('a nested disabled or destroyed instance keeps its own native bar', () => {
        document.body.innerHTML = panel('outer', panel('inner'));
        init('outer');
        const inner = init('inner');
        expect(hidden(content('inner'))).toBe(true);
        inner.disable();
        expect(hidden(content('inner'))).toBe(false);
        inner.enable();
        expect(hidden(content('inner'))).toBe(true);
        inner.destroy();
        expect(hidden(content('inner'))).toBe(false);
        expect(hidden(content('outer'))).toBe(true);
    });
    it('an inert touch instance keeps the native bar and is not marked', () => {
        document.body.innerHTML = panel('a') + panel('b');
        init('b');
        window.matchMedia = () => ({ matches: true });
        try {
            init('a');
        } finally {
            delete window.matchMedia;
        }
        expect(document.getElementById('a').hasAttribute('data-scrollbar-init')).toBe(false);
        expect(hidden(content('a'))).toBe(false);
    });
    it('the hide rule is keyed on data-scrollbar-init', () => {
        document.body.innerHTML = panel('a');
        init('a');
        expect(hideSelector()).toContain('.scrollbar[data-scrollbar-init]');
        document.getElementById('a').removeAttribute('data-scrollbar-init');
        expect(hidden(content('a'))).toBe(false);
    });
    it('the webkit rule uses the same scope', () => {
        document.body.innerHTML = panel('a');
        init('a');
        const css = document.head.querySelector('style[data-scrollbar-base]').textContent;
        expect(css).toContain(`${hideSelector()}::-webkit-scrollbar{display:none}`);
    });
});
