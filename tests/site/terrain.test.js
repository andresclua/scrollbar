import { describe, it, expect } from 'vitest';
import { mulberry32, sampleField, contourSegments, canvasScale } from '../../src/js/site/examples/support/terrain.js';

describe('terrain', () => {
    it('mulberry32 is deterministic per seed and in [0, 1)', () => {
        const a = mulberry32(7);
        const b = mulberry32(7);
        const xs = Array.from({ length: 50 }, () => a());
        expect(xs).toEqual(Array.from({ length: 50 }, () => b()));
        expect(xs.every((v) => v >= 0 && v < 1)).toBe(true);
        expect(mulberry32(8)()).not.toBe(xs[0]);
    });

    it('sampleField is deterministic and sized from width, height and cell', () => {
        const f1 = sampleField({ seed: 3, width: 400, height: 200, cell: 20 });
        const f2 = sampleField({ seed: 3, width: 400, height: 200, cell: 20 });
        expect(f1.cols).toBe(21);
        expect(f1.rows).toBe(11);
        expect(f1.values.length).toBe(21 * 11);
        expect(Array.from(f1.values)).toEqual(Array.from(f2.values));
        expect(f1.values.every(Number.isFinite)).toBe(true);
    });

    it('contourSegments traces a level through a simple ramp', () => {
        // 3x2 grid rising left to right: 0, 1, 2. Level 0.5 crosses between columns 0 and 1.
        const field = { cols: 3, rows: 2, cell: 10, values: Float32Array.from([0, 1, 2, 0, 1, 2]) };
        const segs = contourSegments(field, 0.5);
        expect(segs).toEqual([[5, 0, 5, 10]]);
        expect(contourSegments(field, 5)).toEqual([]);
    });

    it('canvasScale caps the device pixel ratio by a pixel budget', () => {
        expect(canvasScale(1000, 500, 1, 8e6)).toBe(1);
        expect(canvasScale(1000, 500, 3, 8e6)).toBe(2);
        const s = canvasScale(2200, 1500, 2, 8e6);
        expect(s).toBeLessThan(2);
        expect(2200 * 1500 * s * s).toBeLessThanOrEqual(8e6 + 1);
        expect(canvasScale(100, 100, undefined, 8e6)).toBe(1);
    });
});
