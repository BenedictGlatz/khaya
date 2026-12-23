import { EXPERIENCE_YEARS, HIGHEST_BEST_SETS, bestWeeklySets, experienceYears, trainingLevel, trainingStart } from './bestSets';

const TODAY = new Date(2026, 11, 23);

describe('bestWeeklySets', () => {
    it('follows the level, and takes trained people without one', () => {
        expect(bestWeeklySets('beginner')).toEqual({ min: 4, max: 12 });
        expect(bestWeeklySets('intermediate')).toEqual({ min: 8, max: 15 });
        expect(bestWeeklySets('advanced')).toEqual({ min: 12, max: 20 });
        expect(bestWeeklySets(null)).toEqual({ min: 12, max: 20 });
    });

    it('moves a step up for a weak point and down for a strong one', () => {
        expect(bestWeeklySets('advanced', 'weak')).toEqual({ min: 15, max: HIGHEST_BEST_SETS });
        expect(bestWeeklySets('intermediate', 'strong')).toEqual({ min: 4, max: 12 });
        expect(bestWeeklySets('beginner', 'strong')).toEqual({ min: 1, max: 5 });
    });
});

describe('the training experience', () => {
    it('turns into a level at 12 months and at 4 years', () => {
        expect(trainingLevel('2025-12-24', TODAY)).toBe('beginner');
        expect(trainingLevel('2025-12-23', TODAY)).toBe('intermediate');
        expect(trainingLevel('2022-12-24', TODAY)).toBe('intermediate');
        expect(trainingLevel('2022-12-23', TODAY)).toBe('advanced');
        expect(trainingLevel(undefined, TODAY)).toBeNull();
        expect(trainingLevel('soon', TODAY)).toBeNull();
    });

    it('gives back the years that were chosen, also at the end of a month', () => {
        for (const today of [TODAY, new Date(2026, 7, 31), new Date(2028, 1, 29)]) {
            for (const years of EXPERIENCE_YEARS) expect(experienceYears(trainingStart(years, today), today)).toBe(years);
        }
        expect(experienceYears('2024-01-10', TODAY)).toBe(2);
        expect(experienceYears(null, TODAY)).toBeNull();
    });
});
