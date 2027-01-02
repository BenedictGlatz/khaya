import { waterFloor, waterFoundation, waterShare } from './waterScore';

describe('water in the score (#622)', () => {
    it('asks for 1.5 l as the foundation, or for the goal when that is lower', () => {
        expect([10, 6, 4].map(waterFloor)).toEqual([6, 6, 4]);
    });

    it('carries the points by the share drunk, and fully from the foundation on', () => {
        const foundation = (glasses: number): number => waterFoundation({ glasses, goal: 10 });
        expect([0, 3, 6, 10, 20].map(foundation)).toEqual([0, 0.5, 1, 1, 1]);
    });

    it('gives the points between the foundation and the goal, and nothing for more', () => {
        const share = (glasses: number): number | null => waterShare({ glasses, goal: 10 });
        expect([0, 6, 8, 10, 20].map(share)).toEqual([0, 0, 0.5, 1, 1]);
        expect([3, 4].map(glasses => waterShare({ glasses, goal: 4 }))).toEqual([0, 1]);
    });

    it('takes nothing away where nobody counted', () => {
        expect(waterFoundation(null)).toBe(1);
        expect(waterShare(null)).toBeNull();
        // The goal was missed, but not by how much.
        expect(waterFoundation({ glasses: null, goal: 10 })).toBe(1);
        expect(waterShare({ glasses: null, goal: 10 })).toBe(0);
    });
});
