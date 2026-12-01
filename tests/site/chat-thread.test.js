import { describe, it, expect } from 'vitest';
import { shouldStick, unreadLabel, nextFollowing, afterTrim } from '../../src/js/site/examples/support/chat-thread.js';

describe('shouldStick', () => {
    it('sticks when the reader is within the pixel tolerance of the bottom', () => {
        expect(shouldStick({ progressY: 0.99, remaining: 0, tolerance: 24 })).toBe(true);
        expect(shouldStick({ progressY: 0.97, remaining: 24, tolerance: 24 })).toBe(true);
        expect(shouldStick({ progressY: 0.97, remaining: 25, tolerance: 24 })).toBe(false);
    });

    it('does not stick on a long thread just because progress is high (300px up is reading, not following)', () => {
        expect(shouldStick({ progressY: 0.985, remaining: 300, tolerance: 24 })).toBe(false);
    });

    it('falls back to progressY >= 0.98 when the remaining distance is unknown', () => {
        expect(shouldStick({ progressY: 0.98 })).toBe(true);
        expect(shouldStick({ progressY: 0.5 })).toBe(false);
        expect(shouldStick({ progressY: 0.99, remaining: Number.NaN })).toBe(true);
    });

    it('sticks when the thread does not overflow (nothing to read above)', () => {
        expect(shouldStick({ progressY: 0, remaining: 0 })).toBe(true);
    });

    it('uses a default tolerance', () => {
        expect(shouldStick({ progressY: 0.9, remaining: 10 })).toBe(true);
        expect(shouldStick({ progressY: 0.9, remaining: 200 })).toBe(false);
    });
});

describe('nextFollowing', () => {
    it('follows whenever the reader reaches the bottom', () => {
        expect(nextFollowing({ following: false, atBottom: true, y: 900, lastY: 400 })).toBe(true);
    });

    it('stops following when the reader scrolls up', () => {
        expect(nextFollowing({ following: true, atBottom: false, y: 600, lastY: 700 })).toBe(false);
    });

    it('keeps following while a smooth scroll is still travelling down to the bottom', () => {
        expect(nextFollowing({ following: true, atBottom: false, y: 650, lastY: 600 })).toBe(true);
        // A sub-pixel wobble is not the reader scrolling up.
        expect(nextFollowing({ following: true, atBottom: false, y: 599.5, lastY: 600 })).toBe(true);
    });

    it('does not start following by scrolling down short of the bottom', () => {
        expect(nextFollowing({ following: false, atBottom: false, y: 650, lastY: 600 })).toBe(false);
    });
});

describe('unreadLabel', () => {
    it('is empty with nothing unread', () => {
        expect(unreadLabel(0)).toBe('');
        expect(unreadLabel(-2)).toBe('');
        expect(unreadLabel(Number.NaN)).toBe('');
    });

    it('uses the singular for one message', () => {
        expect(unreadLabel(1)).toBe('1 new message');
    });

    it('uses the plural above one and caps the count at 99+', () => {
        expect(unreadLabel(2)).toBe('2 new messages');
        expect(unreadLabel(99)).toBe('99 new messages');
        expect(unreadLabel(140)).toBe('99+ new messages');
    });
});

describe('afterTrim', () => {
    it('keeps following when old messages are trimmed at the bottom', () => {
        const t = afterTrim({ following: true, removedHeight: 90, y: 4000, lastY: 3990 });
        expect(t.following).toBe(true);
    });

    it('never turns the trim into a backwards scroll read as the reader scrolling up', () => {
        // Mid-ease: the last onScroll saw 3990, the position is 4000, and 90px of history are removed above.
        const t = afterTrim({ following: true, removedHeight: 90, y: 4000, lastY: 3990 });
        // The next scroll event reports the compensated position (or more, as the ease continues down).
        expect(nextFollowing({ following: t.following, atBottom: false, y: t.y, lastY: t.lastY })).toBe(true);
        expect(nextFollowing({ following: t.following, atBottom: false, y: t.y + 12, lastY: t.lastY })).toBe(true);
    });

    it('compensates the position by the removed height, following or not', () => {
        expect(afterTrim({ following: false, removedHeight: 120, y: 900, lastY: 900 })).toEqual({ following: false, y: 780, lastY: 780 });
        expect(afterTrim({ following: true, removedHeight: 120, y: 900, lastY: 880 })).toEqual({ following: true, y: 780, lastY: 760 });
    });

    it('clamps at the top and ignores bad heights', () => {
        expect(afterTrim({ following: false, removedHeight: 500, y: 200, lastY: 200 })).toEqual({ following: false, y: 0, lastY: 0 });
        expect(afterTrim({ following: true, removedHeight: Number.NaN, y: 300, lastY: 300 })).toEqual({ following: true, y: 300, lastY: 300 });
    });

    it('a real scroll up after the trim still stops following', () => {
        const t = afterTrim({ following: true, removedHeight: 90, y: 4000, lastY: 4000 });
        expect(nextFollowing({ following: t.following, atBottom: false, y: t.y - 200, lastY: t.y })).toBe(false);
    });
});
