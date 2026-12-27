import { REST_MOTION_MS, RING_LINE, pullLeft, restFrame } from './restMotion';
import type { RestMotion } from './restMotion';

const end = (motion: RestMotion) => restFrame(motion, REST_MOTION_MS[motion], true);

describe('restFrame', () => {
    it('ends each motion where the rest then stands still, without a jump', () => {
        expect(end('rise')).toEqual(restFrame(null, 0, true));
        expect(end('shrink')).toEqual(restFrame(null, 0, false));
        expect(end('grow')).toEqual(restFrame(null, 0, true));
        expect(restFrame('settle', 0, true)).toEqual(restFrame(null, 0, true));
        expect(end('appear')).toEqual(restFrame(null, 0, false));
    });

    it('begins where it was', () => {
        expect(restFrame('shrink', 0, false)).toEqual(restFrame(null, 0, true));
        expect(restFrame('grow', 0, true)).toEqual(restFrame(null, 0, false));
        expect(restFrame('rise', 0, true)).toMatchObject({ dim: 0, down: 1 });
        expect(restFrame('vanish', 0, false)).toEqual(restFrame(null, 0, false));
    });

    it('hides the words before the ring passes over them, and thickens its line on the way', () => {
        const midway = restFrame('shrink', 220, false);
        expect(midway.words).toBe(0);
        expect(midway.figures.opacity).toBe(0);
        expect(midway.flight).toBeGreaterThan(0);
        expect(midway.flight).toBeLessThan(0.6);
        expect(midway.ringLine).toBeGreaterThan(RING_LINE);
        expect(midway.capsuleFigures).toBe(0);
    });

    it('leaves nothing on the page', () => {
        expect(end('sink')).toMatchObject({ dim: 0, down: 1 });
        expect(end('vanish').capsule.opacity).toBe(0);
    });
});

describe('pullLeft', () => {
    it('lets go smoothly either way, and then stands still', () => {
        expect(pullLeft(null, 0, 80)).toBe(0);
        expect(pullLeft('settle', 0, 80)).toBe(80);
        expect(pullLeft('settle', REST_MOTION_MS.settle, 80)).toBe(0);
        expect(pullLeft('shrink', 450, 80)).toBe(0);
        expect(pullLeft('grow', 0, 80)).toBe(0);
    });
});
