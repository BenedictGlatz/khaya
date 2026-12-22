import { BODY_SWAY, FACE_TURN, FACE_X, FACE_Y, LIDS, PUPILS, SPARKLES, WOBBLE_PRESS, WOBBLE_TILT, valueAt } from './dropMotion';
import type { Track } from './dropMotion';

const LOOPS: Track[] = [BODY_SWAY, FACE_TURN, FACE_X, FACE_Y, LIDS, PUPILS, ...SPARKLES.map(({ opacity }) => opacity)];

describe('dropMotion', () => {
    it('gives every moment a value, in order, from 0 to 1, as both platforms demand', () => {
        for (const { times, values } of [...LOOPS, WOBBLE_PRESS, WOBBLE_TILT, ...SPARKLES.flatMap(({ x, y, scale }) => [x, y, scale])]) {
            expect(values).toHaveLength(times.length);
            expect(times[0]).toBe(0);
            expect(times[times.length - 1]).toBe(1);
            expect(times.every((time, index) => index === 0 || time > (times[index - 1] ?? 0))).toBe(true);
            expect(values.every(Number.isFinite)).toBe(true);
        }
    });

    it('repeats without a jump', () => {
        for (const { values } of LOOPS) expect(values[0]).toBeCloseTo(values[values.length - 1] ?? NaN, 5);
    });

    it('lays its head to both sides, the face the same way as the body', () => {
        expect(valueAt(BODY_SWAY, 0.25)).toBeCloseTo(5);
        expect(valueAt(BODY_SWAY, 0.75)).toBeCloseTo(-5);
        expect(valueAt(FACE_TURN, 0.25)).toBeGreaterThan(0);
        expect(valueAt(FACE_X, 0.25)).toBeGreaterThan(0);
    });

    it('starts and ends the wobble at rest, pressing down first', () => {
        for (const wobble of [WOBBLE_PRESS, WOBBLE_TILT]) {
            expect(wobble.values[0]).toBeCloseTo(0);
            expect(wobble.values[wobble.values.length - 1]).toBeCloseTo(0);
        }
        expect(valueAt(WOBBLE_PRESS, 0.08)).toBeGreaterThan(0.05);
    });

    it('lets each sparkle rise while it can be seen, and starts each round without one', () => {
        for (const { y, opacity } of SPARKLES) {
            opacity.values.forEach((seen, index) => {
                const next = index + 1;
                if (seen > 0 && (opacity.values[next] ?? 0) > 0) expect(y.values[next]).toBeLessThanOrEqual(y.values[index] ?? NaN);
            });
        }
        expect(SPARKLES.every(({ opacity }) => opacity.values[0] === 0)).toBe(true);
        for (let time = 0.05; time < 0.9; time += 0.05) {
            expect(Math.max(...SPARKLES.map(({ opacity }) => valueAt(opacity, time)))).toBeGreaterThan(0.3);
        }
    });
});
