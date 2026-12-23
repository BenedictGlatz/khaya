import { BLACK_HOLE_SHARE, GLASS_SHARE, drawLick, patsUntilLick } from './lickOdds';
import type { LickKind } from './lickOdds';
import { TONGUE_TIPS } from './tongueTips';

const DRAWS = 10_000;
const count = (last: LickKind | null): Map<LickKind, number> => {
    const counts = new Map<LickKind, number>();
    for (let index = 0; index < DRAWS; index++) {
        const kind = drawLick(index / DRAWS, last);
        counts.set(kind, (counts.get(kind) ?? 0) + 1);
    }
    return counts;
};

describe('drawLick', () => {
    it('mostly brings one of the six shapes, seldom the glass and hardly ever the black hole', () => {
        const counts = count(null);
        expect(counts.get('glass')).toBeCloseTo(GLASS_SHARE * DRAWS, -1);
        expect(counts.get('blackHole')).toBeCloseTo(BLACK_HOLE_SHARE * DRAWS, -1);
        const each = ((1 - GLASS_SHARE - BLACK_HOLE_SHARE) / TONGUE_TIPS.length) * DRAWS;
        TONGUE_TIPS.forEach((tip) => expect(counts.get(tip)).toBeCloseTo(each, -1));
        expect(counts.get('blackHole') ?? 0).toBeLessThan(counts.get('glass') ?? 0);
        expect(counts.get('glass') ?? 0).toBeLessThan(each);
    });

    it('never brings the same shape twice in a row, and leaves the odds of the special ones alone', () => {
        const counts = count('flower');
        expect(counts.has('flower')).toBe(false);
        expect(counts.get('glass')).toBeCloseTo(GLASS_SHARE * DRAWS, -1);
    });
});

describe('patsUntilLick', () => {
    it('takes five to eight pats', () => {
        expect(patsUntilLick(0)).toBe(5);
        expect(patsUntilLick(0.9999)).toBe(8);
    });
});
