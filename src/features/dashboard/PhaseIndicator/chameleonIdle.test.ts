import { CHAMELEON_ON_BRANCH, pathPoints } from '@shared/Chameleon';
import { IDLE_ACTS, IDLE_SECONDS, NECK, STANDING, bendNeck, bentOutline, idlePose, middleOf, stepIdle } from './chameleonIdle';
import type { IdlePose } from './chameleonIdle';

const numbersOf = ({ bodyTransform, leafAngle, headAngle, gaze }: IdlePose): number[] =>
    [...(bodyTransform.match(/-?\d+\.?\d*/g) ?? []).map(Number), leafAngle, headAngle, gaze.share];

describe('chameleonIdle', () => {
    it.each(IDLE_ACTS)('begins and ends "%s" standing as drawn', (act) => {
        for (const time of [0, IDLE_SECONDS[act]]) {
            numbersOf(idlePose({ act, time }, 1)).forEach((value, index) => expect(value).toBeCloseTo(numbersOf(STANDING)[index] ?? NaN, 3));
        }
    });

    it.each(IDLE_ACTS)('does not jump during "%s"', (act) => {
        let before = numbersOf(STANDING);
        for (let time = 0; time <= IDLE_SECONDS[act]; time += 1 / 60) {
            const now = numbersOf(idlePose({ act, time }, 1));
            // The leaf is the fastest: it wags by less than five degrees a frame.
            now.forEach((value, index) => expect(Math.abs(value - (before[index] ?? NaN))).toBeLessThan(5));
            before = now;
        }
    });

    it('ends each of them by itself', () => {
        expect(stepIdle({ act: 'wag', time: 0 }, 500)).toEqual({ act: 'wag', time: 0.5 });
        expect(stepIdle({ act: 'wag', time: IDLE_SECONDS.wag }, 16)).toBeNull();
    });

    it('gives way to being stroked', () => {
        expect(idlePose({ act: 'look', time: 0.8 }, 0)).toBe(STANDING);
        expect(Math.abs(idlePose({ act: 'look', time: 0.8 }, 0.5).headAngle)).toBeLessThan(Math.abs(idlePose({ act: 'look', time: 0.8 }, 1).headAngle));
    });

    it('turns the head and leaves the feet and the back where they are', () => {
        for (const point of [{ x: 8, y: -2 }, { x: 26, y: 0 }, { x: -30, y: -44 }]) expect(bendNeck(point, 10)).toEqual(point);
        expect(bendNeck({ x: 52, y: -58 }, -10).y).toBeLessThan(-60);
        expect(bendNeck(NECK, 10)).toEqual(NECK);
    });

    it('keeps the outline of every phase and finds its eye', () => {
        for (const { body, watching } of Object.values(CHAMELEON_ON_BRANCH)) {
            const points = pathPoints(body[body.length - 1]?.d ?? '');
            expect(points.length).toBeGreaterThan(50);
            expect(bentOutline(points, 0)).not.toMatch(/NaN/);
            const eye = middleOf(watching[0]?.d ?? '');
            expect(eye.x).toBeGreaterThan(35);
            expect(eye.y).toBeLessThan(-50);
        }
    });
});
