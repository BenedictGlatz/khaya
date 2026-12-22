import { branchSpot } from './phaseBranch';

// The bud's middle and radius on the drawing: it covers the end of the branch.
const BUD_LEFT = 298;

describe('branchSpot', () => {
    it('stands near the left end on the first day and at the bud on the last', () => {
        // Within the spacing of the points the branch is measured at.
        expect(Math.abs(branchSpot(0, false).x - 60)).toBeLessThan(3);
        expect(Math.abs(branchSpot(1, false).x - 272)).toBeLessThan(3);
    });

    it('stands on the branch itself', () => {
        // The branch runs between y 74 and 88 in the drawing box.
        const { y } = branchSpot(0.5, false);
        expect(y).toBeGreaterThan(74);
        expect(y).toBeLessThan(88);
    });

    it('colours in more of the branch as the phase goes on', () => {
        expect(branchSpot(0.8, false).fill.x).toBeGreaterThan(branchSpot(0.2, false).fill.x);
    });

    it('shows a beginning on day 1 and leaves no gap before the bud on the day before the last', () => {
        expect(branchSpot(0, false).fill.x).toBeGreaterThan(50);
        const { fill } = branchSpot(88 / 89, false);
        expect(fill.x + fill.radius).toBeGreaterThan(BUD_LEFT);
        expect(branchSpot(1, true).fill.x).toBe(303);
    });

    it('never colours in further ahead than the head of the chameleon reaches', () => {
        for (let progress = 0; progress <= 1; progress += 0.05) {
            const spot = branchSpot(progress, false);
            expect(spot.fill.x + spot.fill.radius - spot.x).toBeLessThan(38);
        }
    });

    it('keeps a progress outside 0 to 1 on the branch', () => {
        expect(branchSpot(-1, false)).toEqual(branchSpot(0, false));
        expect(branchSpot(2, false)).toEqual(branchSpot(1, false));
    });
});
