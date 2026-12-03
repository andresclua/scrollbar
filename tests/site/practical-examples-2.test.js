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
        const content = dialog.querySelector('.scrollbar__content');
        expect(dialog.getAttribute('aria-labelledby')).toBe('drawer-x-title');
        expect(dialog.querySelector('.scrollbar > .scrollbar__wrapper--y')).not.toBeNull();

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

describe('playground', () => {
    const fire = (form, name, set) => {
        const el = form.elements.namedItem(name);
        set(el);
        form.dispatchEvent(new Event('input', { bubbles: true }));
    };
    const radio = (form, name, value) => {
        form.querySelector(`input[name="${name}"][value="${value}"]`).checked = true;
        form.dispatchEvent(new Event('input', { bubbles: true }));
    };

    it('applies every change to the same instance via update() and rewrites the snippet', async () => {
        const { mountPlayground } = await import('../../src/js/site/examples/playground.js');
        const Scrollbar = (await import('../../src/js/core/Scrollbar.js')).default;
        const spy = vi.spyOn(Scrollbar.prototype, 'update');
        const root = document.createElement('div');
        document.body.append(root);
        const teardown = mountPlayground(root);
        const form = root.querySelector('form');
        const preview = root.querySelector('.scrollbar');
        const code = () => root.querySelector('[data-code] code').textContent;
        expect(code()).toContain("element: '.preview',\n});");

        radio(form, 'axis', 'both');
        expect(preview.querySelector(':scope > .scrollbar__wrapper--x')).not.toBeNull();
        radio(form, 'mode', 'css');
        expect(preview.hasAttribute('data-scrollbar-css')).toBe(true);
        expect(preview.querySelector('[class*="scrollbar__wrapper"]')).toBeNull();
        expect(form.elements.namedItem('lerp').disabled).toBe(true);
        radio(form, 'mode', 'simulated');
        expect(form.elements.namedItem('lerp').disabled).toBe(false);
        fire(form, 'lerp', (el) => { el.value = '0.25'; });
        fire(form, 'thumbNull', (el) => { el.checked = false; });
        expect(preview.style.getPropertyValue('--scrollbar-thumb')).toBe('#6b4bd6');
        expect(code()).toContain("mode: 'simulated',\n  axis: 'both',\n  thumbColor: '#6b4bd6',\n  lerp: 0.25,");

        const instances = new Set(spy.mock.instances);
        expect(spy).toHaveBeenCalledTimes(5);
        expect(instances.size).toBe(1);

        root.querySelector('[data-reset]').click();
        expect(code()).toContain("element: '.preview',\n});");
        expect(preview.style.getPropertyValue('--scrollbar-thumb')).toBe('');
        expect(new Set(spy.mock.instances).size).toBe(1);

        teardown();
        expect(root.children).toHaveLength(0);
        expect(() => teardown()).not.toThrow();
        spy.mockRestore();
    });

    it('keeps two mounts independent', async () => {
        const { mountPlayground } = await import('../../src/js/site/examples/playground.js');
        const a = document.createElement('div');
        const b = document.createElement('div');
        document.body.append(a, b);
        const ta = mountPlayground(a);
        const tb = mountPlayground(b);
        radio(a.querySelector('form'), 'style', 'tertiary');
        expect(a.querySelector('.scrollbar').classList.contains('scrollbar--tertiary')).toBe(true);
        expect(b.querySelector('.scrollbar').classList.contains('scrollbar--tertiary')).toBe(false);
        expect(b.querySelector('.scrollbar').hasAttribute('data-scrollbar-init')).toBe(true);
        expect(b.querySelector('input[name="style"][value="primary"]').checked).toBe(true);
        ta();
        expect(b.querySelector('.scrollbar__wrapper--y')).not.toBeNull();
        tb();
    });
});
