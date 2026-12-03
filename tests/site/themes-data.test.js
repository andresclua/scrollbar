import { describe, it, expect } from 'vitest';
import { THEMES, REQUIRED_VARS, themeOptions, applyTheme } from '../../src/js/site/examples/support/themes-data.js';

describe('theme definitions', () => {
    it('defines the five themes in order', () => {
        expect(THEMES.map((t) => t.id)).toEqual(['light', 'dark', 'neon', 'paper', 'glass']);
    });

    it('has unique ids and labels', () => {
        expect(new Set(THEMES.map((t) => t.id)).size).toBe(THEMES.length);
        expect(new Set(THEMES.map((t) => t.label)).size).toBe(THEMES.length);
    });

    it('includes the scrollbar variables in the required set', () => {
        expect(REQUIRED_VARS).toEqual(expect.arrayContaining(['--scrollbar-thumb', '--scrollbar-thumb-hover', '--scrollbar-track', '--scrollbar-track-rail']));
        expect(new Set(REQUIRED_VARS).size).toBe(REQUIRED_VARS.length);
    });

    it.each(THEMES.map((t) => [t.id, t]))('%s defines every required variable, and only custom properties', (_, theme) => {
        const keys = Object.keys(theme.vars);
        expect(keys.sort()).toEqual([...REQUIRED_VARS].sort());
        keys.forEach((k) => {
            expect(k.startsWith('--')).toBe(true);
            expect(typeof theme.vars[k]).toBe('string');
            expect(theme.vars[k].trim()).not.toBe('');
        });
    });

    it.each(THEMES.map((t) => [t.id, t]))('%s has a valid style and width', (_, theme) => {
        expect(['primary', 'secondary', 'tertiary']).toContain(theme.style);
        expect(Number.isFinite(theme.width) && theme.width > 0).toBe(true);
    });

    it.each(THEMES.map((t) => [t.id, t]))('%s: a tertiary theme never hides its rail behind --scrollbar-track', (_, theme) => {
        if (theme.style !== 'tertiary') return;
        const track = theme.vars['--scrollbar-track'];
        if (track === undefined) return;
        expect(track).not.toBe('transparent');
        expect(track).toBe(theme.vars['--scrollbar-track-rail']);
    });

    it('neon uses the tertiary style', () => {
        expect(THEMES.find((t) => t.id === 'neon').style).toBe('tertiary');
    });
});

describe('themeOptions', () => {
    it('passes style and width and leaves the colors to the CSS variables', () => {
        const t = THEMES[2];
        expect(themeOptions(t)).toEqual({ style: t.style, width: t.width, thumbColor: null, trackColor: null });
    });
});

describe('applyTheme', () => {
    it('writes only custom properties and the theme id on the root', () => {
        const root = document.createElement('div');
        applyTheme(root, THEMES[0]);
        applyTheme(root, THEMES[4]);
        REQUIRED_VARS.forEach((k) => expect(root.style.getPropertyValue(k)).toBe(THEMES[4].vars[k]));
        expect(root.dataset.theme).toBe('glass');
        // Nothing but custom properties inline.
        const props = Array.from({ length: root.style.length }, (_, i) => root.style.item(i));
        expect(props.length).toBeGreaterThan(0);
        expect(props.every((p) => p.startsWith('--'))).toBe(true);
    });
});
