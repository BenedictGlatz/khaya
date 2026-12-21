import { HALF_BODY_LENGTH, WALK_AREA_WIDTH, eyesOpen, isSettled, restingPlace, restingState, stepWalk } from './chameleonWalk';
import type { WalkState } from './chameleonWalk';

const FRAME_MS = 16;

// Steps the chameleon until it settles, or gives up after ten seconds; calls `each` on every frame.
const walkUntilSettled = (start: WalkState, targetX: number, each?: (state: WalkState) => void): { state: WalkState; frames: number } => {
    let state = start;
    let frames = 0;
    while (!isSettled(state, targetX) && frames < 625) {
        state = stepWalk(state, targetX, FRAME_MS);
        each?.(state);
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
        expect(left.tongue).toBe(1);
    });

    it('turns to the other side when the preferred one has no room', () => {
        const place = restingPlace(30, 1);
        expect(place.facing).toBe(-1);
        expect(place.x).toBeGreaterThanOrEqual(HALF_BODY_LENGTH);
        expect(place.x).toBeLessThanOrEqual(WALK_AREA_WIDTH - HALF_BODY_LENGTH);
    });

    it('only moves its tongue to a colour still within reach, staying where it is', () => {
        const start = restingState(150);
        const target = 150 + start.facing * 30;
        const { state } = walkUntilSettled(start, target);
        expect(state.x).toBe(start.x);
        expect(state.tongueX).toBe(target);
        expect(state.tongue).toBe(1);
    });

    it('walks after a colour out of reach, step by step, and stops in front of it', () => {
        const start = restingState(60);
        const target = 280;
        let walked = false;
        const { state, frames } = walkUntilSettled(start, target, (moment) => {
            if (moment.walking && moment.stepAmount > 0) walked = true;
        });
        expect(walked).toBe(true);
        expect(isSettled(state, target)).toBe(true);
        expect(state).toMatchObject({ walking: false, speed: 0, stepAmount: 0, facing: 1, tongue: 1 });
        expect(frames).toBeGreaterThan(20);
    });

    // The turn of the design (#334): tongue in first, the head looks round, the body and tail follow.
    it('turns round through a front view, tongue in, head first and blinking, then catches the colour', () => {
        const start = restingState(200);
        const behind = start.x - start.facing * 60;
        let seenFromFront = false;
        let tongueInWhileTurning = true;
        let headAheadOfBody = false;
        let blinked = false;
        const { state } = walkUntilSettled(start, behind, (moment) => {
            const headCos = Math.cos(moment.head.at);
            if (Math.abs(headCos) < 0.2) {
                seenFromFront = true;
                if (moment.tongue > 0.2) tongueInWhileTurning = false;
            }
            if (Math.abs(moment.head.at - start.head.at) > Math.abs(moment.body.at - start.body.at) + 0.1) headAheadOfBody = true;
            if (eyesOpen(moment) === 0) blinked = true;
        });
        expect(seenFromFront).toBe(true);
        expect(tongueInWhileTurning).toBe(true);
        expect(headAheadOfBody).toBe(true);
        expect(blinked).toBe(true);
        expect(state.facing).toBe(-start.facing);
        expect(state.tongue).toBe(1);
        expect(state.tongueX).toBe(behind);
    });
});
