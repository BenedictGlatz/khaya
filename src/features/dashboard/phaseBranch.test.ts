import { BRANCH_LENGTH, branchSpot } from './phaseBranch';

describe('branchSpot', () => {
    it('stands near the left end on the first day and near the bud on the last', () => {
        // Within the spacing of the points the branch is measured at.
        expect(Math.abs(branchSpot(0, false).x - 60)).toBeLessThan(3);
        expect(Math.abs(branchSpot(1, false).x - 252)).toBeLessThan(3);
    });

    it('stands on the branch itself', () => {
        // The branch runs between y 74 and 88 in the drawing box.
        const { y } = branchSpot(0.5, false);
        expect(y).toBeGreaterThan(74);
        expect(y).toBeLessThan(88);
    });

    it('colours in more of the branch as the phase goes on', () => {
        const early = branchSpot(0.2, false).filledLength;
        const late = branchSpot(0.8, false).filledLength;
        expect(late).toBeGreaterThan(early);
        expect(late).toBeLessThan(BRANCH_LENGTH);
    });

    it('colours in the whole branch once the phase is done', () => {
        expect(branchSpot(1, true).filledLength).toBe(BRANCH_LENGTH);
    });

    it('keeps a progress outside 0 to 1 on the branch', () => {
        expect(branchSpot(-1, false)).toEqual(branchSpot(0, false));
        expect(branchSpot(2, false)).toEqual(branchSpot(1, false));
    });
});
