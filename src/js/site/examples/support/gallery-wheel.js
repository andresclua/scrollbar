// Pure helpers for the horizontal gallery: wheel conversion and snap stops. No DOM access.

const LINE = 40;
const EDGE = 0.5;
const clamp = (v, max) => Math.min(max, Math.max(0, v));

/**
 * Should a wheel event move the gallery horizontally, and to where?
 * `base` is where the gallery is heading (pending target, or scrollLeft when idle).
 * Returns { x } to consume the event, or null to leave it to the browser (page scroll resumes at both ends).
 */
export function wheelToHorizontal({ deltaX = 0, deltaY = 0, deltaMode = 0, ctrlKey = false, base, clientWidth, scrollWidth }) {
    if (ctrlKey || !Number.isFinite(deltaY) || deltaY === 0) return null;
    // Horizontal-dominant gestures (trackpads, shift+wheel) already scroll the gallery natively.
    if (Math.abs(deltaX) >= Math.abs(deltaY)) return null;
    const max = Math.max(0, scrollWidth - clientWidth);
    if (max === 0) return null;
    const delta = deltaY * (deltaMode === 1 ? LINE : deltaMode === 2 ? clientWidth : 1);
    if (delta > 0 && base >= max - EDGE) return null;
    if (delta < 0 && base <= EDGE) return null;
    return { x: clamp(base + delta, max) };
}

/** Card offsets (relative to the scroll origin) to sorted, unique stops within [0, max]. */
export function snapStops(offsets, max) {
    return [...new Set(offsets.map((o) => Math.round(clamp(o, max))))].sort((a, b) => a - b);
}

/** The next stop beyond `current` in direction `dir` (1 or -1); stays at the edge stop when there is none. */
export function stepStop(stops, current, dir) {
    if (!stops.length) return current;
    if (dir > 0) return stops.find((s) => s > current + EDGE) ?? stops[stops.length - 1];
    return [...stops].reverse().find((s) => s < current - EDGE) ?? stops[0];
}

export function nearestStop(stops, x) {
    if (!stops.length) return x;
    return stops.reduce((best, s) => (Math.abs(s - x) < Math.abs(best - x) ? s : best), stops[0]);
}

/** Which step buttons are inert at scroll position `x` of `max` (1px tolerance for fractional scroll). */
export const navState = (x, max) => ({ prevDisabled: x <= 1, nextDisabled: x >= max - 1 });
