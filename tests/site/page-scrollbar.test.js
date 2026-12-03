import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as sass from 'sass';
import Scrollbar from '../../src/js/core/Scrollbar.js';
import { recommendedStyle, THEME_STYLES } from '../../src/js/site/examples/support/page-scrollbar.js';
import '../../src/js/site/examples/page-scrollbar.js';
import { mountExamples } from '../../src/js/site/examples/registry.js';

const NAMES = ['light', 'dark', 'neon', 'paper', 'glass'];

describe('recommendedStyle', () => {
    it('returns the recommended style per theme', () => {
        expect(recommendedStyle('neon')).toBe('tertiary');
        expect(recommendedStyle('paper')).toBe('secondary');
        expect(recommendedStyle('light')).toBe('primary');
    });
    it('returns null for no theme and for unknown names', () => {
        expect(recommendedStyle(null)).toBeNull();
        expect(recommendedStyle(undefined)).toBeNull();
        expect(recommendedStyle('')).toBeNull();
        expect(recommendedStyle('nope')).toBeNull();
        expect(recommendedStyle('toString')).toBeNull();
    });
    it('the browser-side table equals the style values of scss/_theme-data.scss', () => {
        const probe = NAMES.map((n) => `.${n} { s: map.get(sb.theme(${n}), 'style'); }`).join('\n');
        const css = sass.compileString(`@use 'sass:map'; @use 'index' as sb; ${probe}`, { loadPaths: ['scss'] }).css;
        const fromScss = Object.fromEntries([...css.matchAll(/\.(\w+) \{\s*s: "(\w+)";/g)].map((m) => [m[1], m[2]]));
        expect(Object.keys(fromScss)).toEqual(NAMES);
        expect(THEME_STYLES).toEqual(fromScss);
    });
});

describe('page-scrollbar example', () => {
    let destroyAll;
    afterEach(() => {
        destroyAll?.();
        destroyAll = null;
        document.body.textContent = '';
        document.documentElement.removeAttribute('data-scrollbar-theme');
        vi.restoreAllMocks();
    });

    function mount() {
        const host = document.createElement('div');
        document.body.append(host);
        const spy = vi.spyOn(Scrollbar.prototype, 'update');
        destroyAll = mountExamples(host);
        return { host, spy, root: host.querySelector('#example-page-scrollbar .c--example-a__demo') };
    }
    const pick = (root, name, value) => {
        const input = root.querySelector(`input[name="${name}"][value="${value}"]`);
        input.checked = true;
        input.dispatchEvent(new Event('change', { bubbles: true }));
    };

    it('labels its controls: two radio groups, a toggle and an autoHide checkbox', () => {
        const { root } = mount();
        expect(root.querySelectorAll('fieldset')).toHaveLength(2);
        root.querySelectorAll('fieldset').forEach((f) => expect(f.querySelector('legend').textContent.trim()).not.toBe(''));
        expect([...root.querySelectorAll('input[name="pagebar-style"]')].map((i) => i.value)).toEqual(['primary', 'secondary', 'tertiary']);
        expect([...root.querySelectorAll('input[name="pagebar-theme"]')].map((i) => i.value)).toEqual(['', ...NAMES]);
        expect(root.querySelector('button[aria-pressed]').getAttribute('aria-pressed')).toBe('true');
        expect(root.querySelector('input[type="checkbox"]')).not.toBeNull();
    });

    it('creates one Scrollbar and routes every change through update() on that same instance', () => {
        const ctor = vi.spyOn(Scrollbar.prototype, 'destroy');
        const { root, spy } = mount();
        spy.mockClear();
        pick(root, 'pagebar-style', 'tertiary');
        expect(spy).toHaveBeenLastCalledWith({ style: 'tertiary' });
        const box = root.querySelector('input[type="checkbox"]');
        box.checked = false;
        box.dispatchEvent(new Event('change', { bubbles: true }));
        expect(spy).toHaveBeenLastCalledWith({ autoHide: false });
        pick(root, 'pagebar-theme', 'paper');
        expect(spy).toHaveBeenLastCalledWith({ style: 'secondary' });
        expect(new Set(spy.mock.contexts).size).toBe(1);
        expect(spy.mock.contexts[0].el).toBe(document.body);
        expect(ctor).not.toHaveBeenCalled(); // never recreated (a new instance would destroy the old one)
    });

    it('a theme sets the attribute on <html>, applies its recommended style and syncs the style radio', () => {
        const { root } = mount();
        pick(root, 'pagebar-theme', 'neon');
        expect(document.documentElement.dataset.scrollbarTheme).toBe('neon');
        expect(root.querySelector('input[name="pagebar-style"]:checked').value).toBe('tertiary');
        pick(root, 'pagebar-theme', 'paper');
        expect(document.documentElement.dataset.scrollbarTheme).toBe('paper');
        expect(root.querySelector('input[name="pagebar-style"]:checked').value).toBe('secondary');
        pick(root, 'pagebar-style', 'primary'); // a manual style choice stays; the theme is untouched
        expect(document.documentElement.dataset.scrollbarTheme).toBe('paper');
    });

    it('"none" removes the attribute and keeps the current style', () => {
        const { root, spy } = mount();
        pick(root, 'pagebar-theme', 'neon');
        spy.mockClear();
        pick(root, 'pagebar-theme', '');
        expect(document.documentElement.hasAttribute('data-scrollbar-theme')).toBe(false);
        expect(spy).not.toHaveBeenCalled();
        expect(root.querySelector('input[name="pagebar-style"]:checked').value).toBe('tertiary');
    });

    it('the toggle uses disable() and enable() and keeps aria-pressed in sync', () => {
        const dis = vi.spyOn(Scrollbar.prototype, 'disable');
        const en = vi.spyOn(Scrollbar.prototype, 'enable');
        const { root } = mount();
        const btn = root.querySelector('button[aria-pressed]');
        btn.click();
        expect(dis).toHaveBeenCalledTimes(1);
        expect(btn.getAttribute('aria-pressed')).toBe('false');
        btn.click();
        expect(en).toHaveBeenCalledTimes(1);
        expect(btn.getAttribute('aria-pressed')).toBe('true');
    });

    it('teardown destroys the instance, removes the attribute and the markup, and is idempotent', () => {
        const destroy = vi.spyOn(Scrollbar.prototype, 'destroy');
        const { root } = mount();
        pick(root, 'pagebar-theme', 'glass');
        destroyAll();
        expect(destroy).toHaveBeenCalledTimes(1);
        expect(document.documentElement.hasAttribute('data-scrollbar-theme')).toBe(false);
        expect(root.childElementCount).toBe(0);
        expect(() => destroyAll()).not.toThrow();
    });

    it('on touch (inert instance) every control is disabled and no theme attribute is set', () => {
        const original = window.matchMedia;
        window.matchMedia = vi.fn(() => ({ matches: true }));
        try {
            const { root } = mount();
            const controls = [...root.querySelectorAll('input, button')];
            expect(controls.length).toBe(3 + 6 + 1 + 1);
            for (const c of controls) expect(c.disabled, c.name || c.type).toBe(true);
            pick(root, 'pagebar-theme', 'neon'); // even a forced event must not touch <html>
            expect(document.documentElement.hasAttribute('data-scrollbar-theme')).toBe(false);
            expect(root.querySelector('[data-touch]').hidden).toBe(false);
        } finally {
            window.matchMedia = original;
        }
    });

    it('the drawer example names the real label of the toggle ("Smooth scroll")', () => {
        const { root } = mount();
        expect(root.querySelector('.c--pagebar-x__toggle-label').textContent).toBe('Smooth scroll');
        const drawer = readFileSync(resolve(__dirname, '../../src/js/site/examples/drawer.js'), 'utf8');
        expect(drawer).not.toContain('Page scrollbar switch');
        expect(drawer).toContain('Smooth scroll');
    });
});
