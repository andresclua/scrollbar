import { describe, it, expect } from 'vitest';
import { shouldStick, unreadLabel, nextFollowing } from '../../src/js/site/examples/support/chat-thread.js';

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
