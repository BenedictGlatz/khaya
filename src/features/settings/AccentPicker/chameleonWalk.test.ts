import { HALF_BODY_LENGTH, WALK_AREA_WIDTH, isSettled, mouthX, restingPlace, restingState, stepWalk } from './chameleonWalk';
import type { WalkState } from './chameleonWalk';

const FRAME_MS = 16;

// Steps the chameleon until it settles, or gives up after ten seconds.
const walkUntilSettled = (start: WalkState, targetX: number): { state: WalkState; frames: number } => {
    let state = start;
    let frames = 0;
    while (!isSettled(state, targetX) && frames < 625) {
        state = stepWalk(state, targetX, FRAME_MS);
        frames++;
    }
    return { state, frames };
};

describe('chameleonWalk', () => {
    it('stands in front of the colour, looking at it, on the side with room', () => {
        const left = restingState(30);
        expect(left.facing).toBe(-1);
        expect(left.x).toBeGreaterThan(30);
        const right = restingState(280);
        expect(right.facing).toBe(1);
        expect(right.x).toBeLessThan(280);
        expect(isSettled(left, 30)).toBe(true);
    });

    it('turns to the other side when the preferred one has no room', () => {
        const place = restingPlace(30, 1);
        expect(place.facing).toBe(-1);
        expect(place.x).toBeGreaterThanOrEqual(HALF_BODY_LENGTH);
        expect(place.x).toBeLessThanOrEqual(WALK_AREA_WIDTH - HALF_BODY_LENGTH);
    });

    it('only stretches its tongue while the colour stays within reach', () => {
        const start = restingState(150);
        const target = 150 + start.facing * 30;
        expect(stepWalk(start, target, FRAME_MS)).toBe(start);
        expect(Math.abs(target - mouthX(start))).toBeGreaterThan(Math.abs(150 - mouthX(start)));
    });

    it('walks after a colour out of reach, step by step, and stops in front of it', () => {
        const start = restingState(60);
        const target = 280;
        const firstStep = stepWalk(start, target, FRAME_MS);
        expect(firstStep.walking).toBe(true);
        expect(Math.abs(firstStep.x - start.x)).toBeLessThan(5);
        expect(firstStep.stepPhase).toBeGreaterThan(0);

        const { state, frames } = walkUntilSettled(start, target);
        expect(isSettled(state, target)).toBe(true);
        expect(state).toMatchObject({ walking: false, stepPhase: 0, facing: 1, turn: 1 });
        expect(frames).toBeGreaterThan(20);
    });

    it('turns round gradually when the colour passes behind it', () => {
        const start = restingState(200);
        const behind = start.x - start.facing * 60;
        const firstStep = stepWalk(start, behind, FRAME_MS);
        expect(firstStep.facing).toBe(-start.facing);
        expect(Math.abs(firstStep.turn)).toBeLessThan(1);
        expect(Math.abs(firstStep.turn)).toBeGreaterThan(0);

        const { state } = walkUntilSettled(start, behind);
        expect(state.turn).toBe(-start.facing);
    });
});
