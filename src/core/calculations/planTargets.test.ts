import { checkDayAgainstTargets } from './planTargets';

const TARGETS = { calories: 2500, protein: 150 };
const TOLERANCE = 50;

describe('checkDayAgainstTargets', () => {
    it('accepts a day exactly at the edges: 50 kcal either way, protein equal to the target', () => {
        expect(checkDayAgainstTargets({ calories: 2450, protein: 150 }, TARGETS, TOLERANCE))
            .toEqual({ caloriesOffBy: -50, proteinMissing: 0, meetsTargets: true });
        expect(checkDayAgainstTargets({ calories: 2550, protein: 150 }, TARGETS, TOLERANCE))
            .toEqual({ caloriesOffBy: 50, proteinMissing: 0, meetsTargets: true });
    });

    it('accepts more protein than the target', () => {
        expect(checkDayAgainstTargets({ calories: 2500, protein: 190 }, TARGETS, TOLERANCE).meetsTargets).toBe(true);
    });

    it('fails a day just past the calorie tolerance, either way', () => {
        expect(checkDayAgainstTargets({ calories: 2449, protein: 160 }, TARGETS, TOLERANCE))
            .toEqual({ caloriesOffBy: -51, proteinMissing: 0, meetsTargets: false });
        expect(checkDayAgainstTargets({ calories: 2550.6, protein: 160 }, TARGETS, TOLERANCE).meetsTargets).toBe(false);
    });

    it('judges protein at one decimal, as it is shown', () => {
        expect(checkDayAgainstTargets({ calories: 2500, protein: 149.96 }, TARGETS, TOLERANCE))
            .toEqual({ caloriesOffBy: 0, proteinMissing: 0, meetsTargets: true });
    });

    it('fails a day short of the protein target, saying how much is missing', () => {
        expect(checkDayAgainstTargets({ calories: 2500, protein: 149.9 }, TARGETS, TOLERANCE))
            .toEqual({ caloriesOffBy: 0, proteinMissing: 0.1, meetsTargets: false });
        expect(checkDayAgainstTargets({ calories: 2500, protein: 132.35 }, TARGETS, TOLERANCE))
            .toEqual({ caloriesOffBy: 0, proteinMissing: 17.7, meetsTargets: false });
    });
});
