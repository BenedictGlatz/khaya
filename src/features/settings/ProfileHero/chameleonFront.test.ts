import { CHAMELEON_FRONT } from '@shared/Chameleon';
import { FRONT_AT_REST, FRONT_EYES, FRONT_FEET, FRONT_LEAF, bendPoint, endPoke, frontOutline, frontPose, quietFor, shutEye, startPoke, stepFront } from './chameleonFront';
import type { FrontState } from './chameleonFront';

const FRAME_MS = 16;
const pass = (start: FrontState, milliseconds: number, each?: (state: FrontState) => void): FrontState => {
    let state = start;
    for (let passed = 0; passed < milliseconds; passed += FRAME_MS) {
        state = stepFront(state, FRAME_MS);
        each?.(state);
    }
    return state;
};

describe('chameleonFront', () => {
    it('takes the drawing apart without losing a shape', () => {
        expect(FRONT_LEAF.length + FRONT_FEET.length + 1).toBe(CHAMELEON_FRONT.body.length);
        expect(frontOutline(0)).toMatch(/^M-?\d/);
        expect(frontOutline(11)).not.toMatch(/NaN|undefined/);
    });

    it('bends the head and leaves the feet where they are', () => {
        expect(bendPoint({ x: 9, y: -2 }, 11)).toEqual({ x: 9, y: -2 });
        expect(bendPoint({ x: 0, y: -69 }, 11).x).toBeGreaterThan(8);
        expect(bendPoint({ x: 0, y: -69 }, -11).x).toBeLessThan(-8);
    });

    it('lays its head to both sides and blinks by itself', () => {
        let left = 0;
        let right = 0;
        let blinks = 0;
        let wasShut = false;
        pass(FRONT_AT_REST, 30000, (state) => {
            left = Math.min(left, state.tilt);
            right = Math.max(right, state.tilt);
            const isShut = frontPose(state).eyes === 'shut';
            if (isShut && !wasShut) blinks += 1;
            wasShut = isShut;
        });
        expect(left).toBeLessThan(-9);
        expect(right).toBeGreaterThan(9);
        expect(blinks).toBeGreaterThan(5);
    });

    it('gives way to the finger with its eyes squeezed shut, for as long as it stays', () => {
        const held = pass(startPoke(FRONT_AT_REST, 0.2), 3000);
        expect(frontPose(held).eyes).toBe('squeezed');
        expect(held.tilt).toBeGreaterThan(5);
        expect(held.press).toBeGreaterThan(0.1);
        expect(quietFor(held)).toBe(Infinity);
        expect(pass(startPoke(FRONT_AT_REST, 0.8), 3000).tilt).toBeLessThan(-5);
    });

    it('springs back after even a short tap, looks surprised, and is calm again', () => {
        const tapped = endPoke(pass(startPoke(FRONT_AT_REST, 0.2), 48));
        let mostSurprise = 0;
        let swingsPast = false;
        pass(tapped, 1500, (state) => {
            mostSurprise = Math.max(mostSurprise, frontPose(state).surprise);
            if (state.press < -0.01) swingsPast = true;
        });
        expect(mostSurprise).toBe(1);
        expect(swingsPast).toBe(true);
        expect(Math.abs(pass(tapped, 2800).press)).toBeLessThan(0.001);
    });

    it('does not need to be drawn most of the time', () => {
        let moving = 0;
        let frames = 0;
        pass(FRONT_AT_REST, 60000, (state) => {
            frames += 1;
            if (quietFor(state) === 0) moving += 1;
        });
        expect(moving / frames).toBeLessThan(0.4);
    });

    it('draws a shut eye as one line, squeezed or not', () => {
        for (const eye of FRONT_EYES) {
            expect(shutEye(eye, 5, false)).toMatch(/^M\S+ \S+Q/);
            expect(shutEye(eye, 5, true)).toMatch(/^M\S+ \S+L\S+ \S+L/);
        }
    });
});
