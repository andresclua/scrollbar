import { describe, it, expect } from 'vitest';
import { shouldLoadMore, sightings } from '../../src/js/site/examples/support/feed.js';

describe('shouldLoadMore', () => {
    const base = { progressY: 0.96, loading: false, count: 12, max: 48, threshold: 0.95 };

    it('loads once the reader reaches the threshold', () => {
        expect(shouldLoadMore(base)).toBe(true);
        expect(shouldLoadMore({ ...base, progressY: 0.95 })).toBe(true);
        expect(shouldLoadMore({ ...base, progressY: 1 })).toBe(true);
    });

    it('does not load short of the threshold', () => {
        expect(shouldLoadMore({ ...base, progressY: 0.94 })).toBe(false);
        expect(shouldLoadMore({ ...base, progressY: 0 })).toBe(false);
    });

    it('never starts a second load while one is in flight', () => {
        expect(shouldLoadMore({ ...base, loading: true })).toBe(false);
    });

    it('stops at the cap', () => {
        expect(shouldLoadMore({ ...base, count: 47 })).toBe(true);
        expect(shouldLoadMore({ ...base, count: 48 })).toBe(false);
        expect(shouldLoadMore({ ...base, count: 60 })).toBe(false);
    });

    it('defaults the threshold to 0.95', () => {
        const { threshold, ...rest } = base;
        expect(shouldLoadMore({ ...rest, progressY: 0.95 })).toBe(true);
        expect(shouldLoadMore({ ...rest, progressY: 0.9 })).toBe(false);
    });

    it('rejects missing or non-finite numbers', () => {
        expect(shouldLoadMore({ ...base, progressY: Number.NaN })).toBe(false);
        expect(shouldLoadMore({ ...base, max: undefined })).toBe(false);
        expect(shouldLoadMore({ ...base, count: undefined })).toBe(false);
        expect(shouldLoadMore()).toBe(false);
    });
});

describe('sightings', () => {
    it('is deterministic and continues where the previous batch ended', () => {
        const all = sightings(0, 12);
        expect(sightings(0, 12)).toEqual(all);
        expect(sightings(6, 6)).toEqual(all.slice(6));
    });

    it('returns complete records with increasing age', () => {
        const batch = sightings(0, 30);
        expect(batch).toHaveLength(30);
        for (const s of batch) {
            expect(s.species && s.latin && s.place && s.observer && s.habitat).toBeTruthy();
            expect(s.count).toBeGreaterThan(0);
        }
        for (let i = 1; i < batch.length; i++) expect(batch[i].minutesAgo).toBeGreaterThan(batch[i - 1].minutesAgo);
        expect(sightings(0, 0)).toEqual([]);
    });
});
