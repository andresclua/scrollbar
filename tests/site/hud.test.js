import { describe, it, expect } from 'vitest';
import { mountHud } from '../../src/js/site/hud.js';

describe('mountHud', () => {
    it('returns a no-op when el is null', () => {
        const update = mountHud(null);
        expect(typeof update).toBe('function');
        expect(() => update({ x: 1, y: 2, progressX: 0, progressY: 0 })).not.toThrow();
    });

    it('writes x, y, progressX and progressY', () => {
        const el = document.createElement('div');
        const update = mountHud(el);
        update({ x: 12.4, y: 340.6, progressX: 0.5, progressY: 0.256 });
        const val = (k) => el.querySelector(`[data-hud="${k}"]`).textContent;
        expect(val('x')).toBe('12');
        expect(val('y')).toBe('341');
        expect(val('progressX')).toBe('50%');
        expect(val('progressY')).toBe('26%');
    });

    it('starts at zero before any scroll', () => {
        const el = document.createElement('div');
        mountHud(el);
        expect(el.querySelector('[data-hud="y"]').textContent).toBe('0');
    });
});
