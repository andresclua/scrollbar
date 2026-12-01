import { describe, it, expect, afterEach } from 'vitest';
import '../../src/js/site/examples/drawer.js';
import { mountExamples } from '../../src/js/site/examples/registry.js';

afterEach(() => {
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
