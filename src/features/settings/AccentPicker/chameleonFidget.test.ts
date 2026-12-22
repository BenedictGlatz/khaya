import { FIDGETS, FIDGET_SECONDS, NO_FIDGET, PEEK_TURN, fidgetPose } from './chameleonFidget';
import { restingState, stepWalk, walkPose } from './chameleonWalk';
import type { WalkState } from './chameleonWalk';

const FRAME_MS = 16;
const pass = (start: WalkState, targetX: number, milliseconds: number, each?: (state: WalkState) => void): WalkState => {
    let state = start;
    for (let passed = 0; passed < milliseconds; passed += FRAME_MS) {
        state = stepWalk(state, targetX, FRAME_MS);
        each?.(state);
    }
    return state;
};
const untilPeek = (targetX: number): WalkState => {
    let state = restingState(targetX);
    for (let frame = 0; frame < 5000 && walkPose(state).turn < PEEK_TURN * 0.99; frame++) state = stepWalk(state, targetX, FRAME_MS);
    return state;
};

describe('chameleonFidget', () => {
    it.each(FIDGETS)('begins and ends "%s" standing still', (fidget) => {
        for (const time of [0, FIDGET_SECONDS[fidget]]) {
            const pose = fidgetPose(fidget, time, 1);
            for (const key of ['sway', 'bob', 'tug', 'lookAway', 'peek', 'tread'] as const) expect(pose[key]).toBeCloseTo(NO_FIDGET[key], 5);
        }
    });

    it('does all of them while it waits, without leaving its place or losing the colour', () => {
        const target = 210;
        const start = restingState(target);
        const seen = new Set<string>();
        const end = pass(start, target, 45000, (state) => {
            if (state.fidget) seen.add(state.fidget);
            expect(Math.abs(state.x - start.x)).toBeLessThan(1);
            expect(state.facing).toBe(start.facing);
        });
        expect([...seen].sort()).toEqual([...FIDGETS].sort());
        expect(end.tongueX).toBe(target);
    });

    it('has its tongue in before it looks round, and out again after', () => {
        const target = 100;
        const peeking = untilPeek(target);
        expect(peeking.tongue).toBe(0);
        const after = pass(peeking, target, 4000);
        expect(walkPose(after).turn).toBe(0);
        expect(after.tongue).toBe(1);
    });

    it('drops everything when the colour moves, and catches it', () => {
        const peeking = untilPeek(100);
        const disturbed = pass(peeking, 250, 250);
        expect(disturbed.fidget).toBeNull();
        const arrived = pass(disturbed, 250, 6000);
        expect(arrived.tongue).toBe(1);
        expect(arrived.tongueX).toBe(250);
    });

    it.each(FIDGETS)('follows a colour that moves in the middle of "%s", wherever it goes', (fidget) => {
        for (const share of [0.1, 0.5, 0.9]) {
            for (const colour of [5, 90, 115, 200, 300]) {
                let state = restingState(100);
                const isThere = (): boolean => state.fidget === fidget && state.fidgetTime >= share * FIDGET_SECONDS[fidget];
                for (let frame = 0; frame < 5000 && !isThere(); frame++) state = stepWalk(state, 100, FRAME_MS);
                expect(state.fidget).toBe(fidget);

                expect(pass(state, colour, 250).fidget).toBeNull();
                let isCaught = false;
                pass(state, colour, 6000, (now) => { isCaught = isCaught || (now.tongue === 1 && now.tongueX === colour); });
                expect(isCaught).toBe(true);
            }
        }
    });

    it('does not fidget while it is on its way', () => {
        pass(restingState(40), 280, 1500, (state) => expect(state.fidget).toBeNull());
    });
});
