import { smoothWeights, trendCurve } from './weightTrend';

describe('smoothWeights', () => {
    it('keeps a few weigh-ins as they are', () => {
        const points = [{ x: 0, y: 95 }, { x: 1, y: 97.2 }, { x: 3, y: 97 }, { x: 5, y: 95.6 }];
        expect(smoothWeights(points)).toEqual(points);
    });

    it('evens out the daily ups and downs of many weigh-ins', () => {
        // A zigzag around 96 kg: every other day a kilo up.
        const points = Array.from({ length: 20 }, (_, day) => ({ x: day, y: day % 2 === 0 ? 96 : 97 }));
        const smoothed = smoothWeights(points);
        for (const point of smoothed.slice(3, -3)) {
            expect(point.y).toBeGreaterThan(96.3);
            expect(point.y).toBeLessThan(96.7);
        }
    });
});

describe('trendCurve', () => {
    const points = [{ x: 0, y: 95 }, { x: 1, y: 97.2 }, { x: 3, y: 97 }, { x: 5, y: 95.6 }];
    const curve = trendCurve(points, 95, 97.2);

    it('runs from the first to the last point', () => {
        expect(curve[0]).toEqual({ x: 0, y: 95 });
        expect(curve[curve.length - 1]).toEqual({ x: 5, y: 95.6 });
    });

    it('passes through every point', () => {
        for (const point of points) {
            const onCurve = curve.find(candidate => candidate.x === point.x);
            expect(onCurve?.y).toBeCloseTo(point.y, 1);
        }
    });

    it('swings past the data by a hair at most', () => {
        const margin = 0.12 * (97.2 - 95);
        for (const point of curve) {
            expect(point.y).toBeLessThanOrEqual(97.2 + margin);
            expect(point.y).toBeGreaterThanOrEqual(95 - margin);
        }
    });

    it('has no corner at a point: it leaves in the direction it came in', () => {
        // Around x = 1 the slope just before and just after are nearly the same.
        const index = curve.findIndex(point => point.x === 1);
        const before = curve[index - 1];
        const at = curve[index];
        const after = curve[index + 1];
        if (!before || !at || !after) throw new Error('curve too short');
        const slopeIn = (at.y - before.y) / (at.x - before.x);
        const slopeOut = (after.y - at.y) / (after.x - at.x);
        expect(Math.abs(slopeIn - slopeOut)).toBeLessThan(0.5);
    });
});
