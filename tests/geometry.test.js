import { describe, it, expect } from 'vitest';
import { hasOverflow, thumbSize, thumbOffset, scrollFromThumb, progress } from '../src/js/core/geometry.js';

describe('geometry', () => {
    it('hasOverflow', () => {
        expect(hasOverflow(200, 1000)).toBe(true);
        expect(hasOverflow(200, 201)).toBe(false);
        expect(hasOverflow(200, 200)).toBe(false);
    });
    it('thumbSize', () => {
        expect(thumbSize(200, 1000, 200, 32)).toBe(40);
        expect(thumbSize(200, 100000, 200, 32)).toBe(32);
        expect(thumbSize(200, 200, 200, 32)).toBe(0);
        expect(thumbSize(0, 0, 0, 32)).toBe(0);
    });
    it('thumbOffset', () => {
        expect(thumbOffset(400, 200, 1000, 200, 40)).toBe(80);
        expect(thumbOffset(0, 0, 0, 0, 0)).toBe(0);
        expect(thumbOffset(9999, 200, 1000, 200, 40)).toBe(160);
        expect(thumbOffset(-5, 200, 1000, 200, 40)).toBe(0);
    });
    it('scrollFromThumb', () => {
        expect(scrollFromThumb(0, 80, 200, 1000, 200, 40)).toBe(400);
        expect(scrollFromThumb(0, 9999, 200, 1000, 200, 40)).toBe(800);
        expect(scrollFromThumb(0, -9999, 200, 1000, 200, 40)).toBe(0);
        expect(scrollFromThumb(123, 50, 200, 1000, 200, 200)).toBe(123);
        expect(scrollFromThumb(0, 50, 200, 100, 200, 40)).toBe(0);
    });
    it('progress', () => {
        expect(progress(400, 200, 1000)).toBe(0.5);
        expect(progress(0, 200, 200)).toBe(0);
        expect(progress(5000, 200, 1000)).toBe(1);
    });
});
