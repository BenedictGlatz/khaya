import { clampShare, shareBetween, shareOut, tenthsOf } from './scoreParts';

describe('shareBetween', () => {
    it('falls in a straight line, whichever side the end lies on', () => {
        expect([5, 10, 15, 20, 25].map(amount => shareBetween(amount, 10, 20))).toEqual([1, 1, 0.5, 0, 0]);
        expect([5, 10, 15, 20, 25].map(amount => shareBetween(amount, 20, 10))).toEqual([0, 0, 0.5, 1, 1]);
    });
});

describe('clampShare', () => {
    it('keeps nonsense out', () => {
        expect([-1, 0.4, 3, NaN].map(clampShare)).toEqual([0, 0.4, 1, 0]);
    });
});

describe('shareOut', () => {
    it('gives the points of what is not counted to the neighbours, by their weight', () => {
        const parts = shareOut([{ key: 'training', share: 1 }, { key: 'steps', share: 0.5 }, { key: 'heart', share: null }], 400);
        expect(parts.map(({ points, max }) => [points, max])).toEqual([[22.9, 22.9], [8.6, 17.1], [0, 0]]);
        expect(tenthsOf(parts)).toBe(315);
    });

    it('loses no tenth when the shares do not come out even', () => {
        const third = { key: 'fat', share: 1 } as const;
        expect(tenthsOf(shareOut([third, third, third], 100))).toBe(100);
    });

    it('does not count a group of which nothing is known', () => {
        const [sleep] = shareOut([{ key: 'sleep', parts: [{ key: 'duration', share: null }] }], 200);
        const none = { points: 0, max: 0, isCounted: false, parts: [] };
        expect(sleep).toEqual({ ...none, key: 'sleep', parts: [{ ...none, key: 'duration' }] });
    });
});
