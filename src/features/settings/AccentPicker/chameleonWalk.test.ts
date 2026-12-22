import { WALK_AREA_WIDTH, WALK_EDGE, restingState, stepWalk, walkPose } from './chameleonWalk';
import type { WalkState } from './chameleonWalk';

const FRAME_MS = 16;

const follow = (start: WalkState, targetX: number, milliseconds: number, each?: (state: WalkState) => void): WalkState => {
    let state = start;
    for (let passed = 0; passed < milliseconds; passed += FRAME_MS) {
        state = stepWalk(state, targetX, FRAME_MS);
        each?.(state);
    }
    return state;
};

describe('chameleonWalk', () => {
    it('rests beside the colour, looking at it, its tongue on it', () => {
        expect(restingState(30)).toMatchObject({ facing: -1, tongue: 1 });
        expect(restingState(280)).toMatchObject({ facing: 1, tongue: 1 });
        expect(restingState(30).x).toBeGreaterThan(30);
    });

    it('only stretches its tongue to a colour still within reach', () => {
        const start = restingState(200);
        const state = follow(start, 210, 500);
        expect(state.x).toBe(start.x);
        expect(state.tongueX).toBe(210);
    });

    it('pulls the tongue in, turns round and catches a colour behind it', () => {
        let tongueInTurn = 0;
        let closedItsEyes = false;
        const state = follow(restingState(280), 40, 6000, (moment) => {
            if (moment.isTurning) tongueInTurn = Math.max(tongueInTurn, moment.tongue);
            if (moment.isTurning && walkPose(moment).eyesOpen === 0) closedItsEyes = true;
        });
        expect(tongueInTurn).toBeLessThan(0.2);
        expect(closedItsEyes).toBe(true);
        expect(state).toMatchObject({ facing: -1, tongue: 1, isTurning: false, isWalking: false });
    });

    it('never gets stuck or jumps, wherever the colours are', () => {
        for (let from = 26; from <= 282; from += 32) {
            for (let to = 26; to <= 282; to += 16) {
                let lastX = restingState(from).x;
                const state = follow(restingState(from), to, 7000, (moment) => {
                    expect(Math.abs(moment.x - lastX)).toBeLessThan(4);
                    lastX = moment.x;
                });
                // It has the colour, unless it is just looking round at you.
                expect(state.tongue === 1 || state.fidget === 'peek').toBe(true);
                expect(state.x).toBeGreaterThanOrEqual(WALK_EDGE);
                expect(state.x).toBeLessThanOrEqual(WALK_AREA_WIDTH - WALK_EDGE);
            }
        }
    });

    it('is pulled along by a tongue stretched too long, hurries, and catches its breath', () => {
        let topSpeed = 0;
        let mostStrain = 0;
        let breathes = false;
        const state = follow(restingState(282), 26, 6000, (moment) => {
            topSpeed = Math.max(topSpeed, Math.abs(moment.speed));
            mostStrain = Math.max(mostStrain, moment.strain);
            if (moment.relief > 0 && walkPose(moment).eyesOpen === 0) breathes = true;
        });
        expect(topSpeed).toBeGreaterThan(120);
        expect(mostStrain).toBeGreaterThan(0.7);
        expect(breathes).toBe(true);
        expect(state).toMatchObject({ strain: 0, relief: 0, tongue: 1 });
    });

    it('walks calmly to a colour only a little too far away', () => {
        let mostStrain = 0;
        follow(restingState(200), 224, 3000, (moment) => {
            mostStrain = Math.max(mostStrain, moment.strain);
        });
        expect(mostStrain).toBe(0);
    });
});
