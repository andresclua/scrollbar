import { describe, it, expect } from 'vitest';
import { wheelToHorizontal, snapStops, stepStop, nearestStop, navState } from '../../src/js/site/examples/support/gallery-wheel.js';

// A gallery 1000px wide showing 400px: max scrollLeft is 600.
const g = (extra) => ({ clientWidth: 400, scrollWidth: 1000, base: 200, deltaX: 0, deltaY: 0, deltaMode: 0, ...extra });

describe('wheelToHorizontal', () => {
    it('turns a vertical wheel into a horizontal target', () => {
        expect(wheelToHorizontal(g({ deltaY: 100 }))).toEqual({ x: 300 });
        expect(wheelToHorizontal(g({ deltaY: -150 }))).toEqual({ x: 50 });
    });

    it('clamps the target to the scrollable range', () => {
        expect(wheelToHorizontal(g({ base: 550, deltaY: 300 }))).toEqual({ x: 600 });
        expect(wheelToHorizontal(g({ base: 30, deltaY: -300 }))).toEqual({ x: 0 });
    });

    it('returns null at the end it is moving towards, so the page scroll resumes', () => {
        expect(wheelToHorizontal(g({ base: 600, deltaY: 100 }))).toBeNull();
        expect(wheelToHorizontal(g({ base: 0, deltaY: -100 }))).toBeNull();
        // Sub-pixel leftovers count as the end.
        expect(wheelToHorizontal(g({ base: 599.7, deltaY: 100 }))).toBeNull();
    });

    it('still moves away from an end', () => {
        expect(wheelToHorizontal(g({ base: 600, deltaY: -100 }))).toEqual({ x: 500 });
        expect(wheelToHorizontal(g({ base: 0, deltaY: 100 }))).toEqual({ x: 100 });
    });

    it('leaves horizontal-dominant gestures (trackpad, shift+wheel) to the browser', () => {
        expect(wheelToHorizontal(g({ deltaX: 80, deltaY: 20 }))).toBeNull();
        expect(wheelToHorizontal(g({ deltaX: 50, deltaY: 50 }))).toBeNull();
    });

    it('ignores zero deltas, pinch-zoom and galleries without overflow', () => {
        expect(wheelToHorizontal(g({ deltaY: 0 }))).toBeNull();
        expect(wheelToHorizontal(g({ deltaY: 100, ctrlKey: true }))).toBeNull();
        expect(wheelToHorizontal(g({ deltaY: 100, scrollWidth: 400 }))).toBeNull();
        expect(wheelToHorizontal(g({ deltaY: Number.NaN }))).toBeNull();
    });

    it('scales line and page delta modes', () => {
        expect(wheelToHorizontal(g({ deltaY: 3, deltaMode: 1 }))).toEqual({ x: 320 });
        expect(wheelToHorizontal(g({ deltaY: 1, deltaMode: 2 }))).toEqual({ x: 600 });
    });
});

describe('snap stops', () => {
    it('clamps, sorts and dedupes card offsets', () => {
        expect(snapStops([0, 320, 640, 960, 1280], 1000)).toEqual([0, 320, 640, 960, 1000]);
        expect(snapStops([640, 0, 1500, 320, 1800], 1000)).toEqual([0, 320, 640, 1000]);
    });

    it('steps to the next or previous stop beyond the current position', () => {
        const stops = [0, 320, 640, 1000];
        expect(stepStop(stops, 0, 1)).toBe(320);
        expect(stepStop(stops, 320, 1)).toBe(640);
        expect(stepStop(stops, 321, 1)).toBe(640);
        expect(stepStop(stops, 400, -1)).toBe(320);
        expect(stepStop(stops, 320.5, -1)).toBe(0);
    });

    it('stays at the edge stop when there is nothing further', () => {
        const stops = [0, 320, 640, 1000];
        expect(stepStop(stops, 1000, 1)).toBe(1000);
        expect(stepStop(stops, 0, -1)).toBe(0);
        expect(stepStop([], 50, 1)).toBe(50);
    });

    it('finds the nearest stop', () => {
        expect(nearestStop([0, 320, 640], 170)).toBe(320);
        expect(nearestStop([0, 320, 640], 150)).toBe(0);
        expect(nearestStop([], 42)).toBe(42);
    });
});

describe('navState', () => {
    it('disables previous at the start and next at the end, with 1px tolerance', () => {
        expect(navState(0, 600)).toEqual({ prevDisabled: true, nextDisabled: false });
        expect(navState(300, 600)).toEqual({ prevDisabled: false, nextDisabled: false });
        expect(navState(599.5, 600)).toEqual({ prevDisabled: false, nextDisabled: true });
        expect(navState(0.6, 600)).toEqual({ prevDisabled: true, nextDisabled: false });
    });

    it('disables both when there is nothing to scroll', () => {
        expect(navState(0, 0)).toEqual({ prevDisabled: true, nextDisabled: true });
    });
});
