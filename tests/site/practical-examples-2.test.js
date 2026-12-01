import { describe, it, expect, afterEach, vi } from 'vitest';
import '../../src/js/site/examples/drawer.js';
import '../../src/js/site/examples/dynamic.js';
import { mountExamples } from '../../src/js/site/examples/registry.js';

afterEach(() => {
    vi.useRealTimers();
    document.body.textContent = '';
});

const mount = () => {
    const host = document.createElement('div');
    document.body.append(host);
    return { host, destroyAll: mountExamples(host) };
};

describe('drawer example', () => {
    it('opens as a dialog, moves focus in, closes from the close button and returns focus', () => {
        const { host, destroyAll } = mount();
        const demo = host.querySelector('#example-drawer .c--example-a__demo');
        const opener = demo.querySelector('[data-open]');
        const dialog = demo.querySelector('dialog');
        const content = dialog.querySelector('.c--scrollbar-a__content');
        expect(dialog.getAttribute('aria-labelledby')).toBe('drawer-x-title');
        expect(dialog.querySelector('.c--scrollbar-a > .c--scrollbar-a__track--y')).not.toBeNull();

        opener.click();
        expect(dialog.hasAttribute('open')).toBe(true);
        expect(document.activeElement).toBe(content);

        dialog.querySelector('.c--drawer-x__close').click();
        expect(dialog.hasAttribute('open')).toBe(false);
        expect(document.activeElement).toBe(opener);

        destroyAll();
    });

    it('closes on a backdrop click that also started on the backdrop, not on one that started inside', () => {
        const { host, destroyAll } = mount();
        const opener = host.querySelector('#example-drawer [data-open]');
        const dialog = host.querySelector('#example-drawer dialog');
        const panel = dialog.querySelector('.c--drawer-x__panel');

        opener.click();
        panel.dispatchEvent(new Event('pointerdown', { bubbles: true }));
        dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        expect(dialog.hasAttribute('open')).toBe(true);

        dialog.dispatchEvent(new Event('pointerdown', { bubbles: true }));
        dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        expect(dialog.hasAttribute('open')).toBe(false);
        destroyAll();
    });

    it('tears down completely, closing an open drawer, and is idempotent', () => {
        const { host, destroyAll } = mount();
        const demo = host.querySelector('#example-drawer .c--example-a__demo');
        demo.querySelector('[data-open]').click();
        destroyAll();
        expect(demo.children).toHaveLength(0);
        expect(demo.classList.contains('c--drawer-x')).toBe(false);
        expect(() => destroyAll()).not.toThrow();
    });
});

describe('dynamic content example', () => {
    it('loads a batch per click, one at a time, up to the cap, then shows the end of the feed', () => {
        vi.useFakeTimers();
        const { host, destroyAll } = mount();
        const demo = host.querySelector('#example-dynamic .c--example-a__demo');
        const list = demo.querySelector('[data-list]');
        const more = demo.querySelector('[data-more]');
        const end = demo.querySelector('[data-end]');
        expect(list.children).toHaveLength(12);

        more.click();
        more.click(); // ignored: a load is in flight
        expect(more.getAttribute('aria-disabled')).toBe('true');
        vi.runAllTimers();
        expect(list.children).toHaveLength(18);
        expect(document.activeElement).toBe(list.children[12]);

        for (let i = 0; i < 10; i++) {
            more.click();
            vi.runAllTimers();
        }
        expect(list.children).toHaveLength(48);
        expect(more.hidden).toBe(true);
        expect(end.hidden).toBe(false);

        more.click(); // ignored at the cap: no timer starts
        expect(vi.getTimerCount()).toBe(0);
        destroyAll();
        expect(vi.getTimerCount()).toBe(0);
        expect(demo.children).toHaveLength(0);
        expect(() => destroyAll()).not.toThrow();
    });

    it('clears a load in flight on teardown', () => {
        vi.useFakeTimers();
        const { host, destroyAll } = mount();
        host.querySelector('#example-dynamic [data-more]').click();
        expect(vi.getTimerCount()).toBeGreaterThan(0);
        destroyAll();
        expect(vi.getTimerCount()).toBe(0);
    });
});
