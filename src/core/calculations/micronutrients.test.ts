import { MICRONUTRIENTS, MICRONUTRIENT_KEYS } from '@core/constants/micronutrients';
import { micronutrientMeals, micronutrientStanding, readMicronutrients, referenceAmount, summarizeMicronutrients } from './micronutrients';
import type { MicronutrientSum } from './micronutrients';

const LENTILS = 1;
const RICE = 2;
const TABLET = 3;
const ingredients = [
    { id: LENTILS, micronutrients: { iron: { amount: 6, origin: 'estimate' as const }, magnesium: { amount: 100, origin: 'typed' as const } } },
    { id: RICE },
    { id: TABLET, micronutrients: { magnesium: { amount: 20_000, origin: 'typed' as const } } },
];
// Two portions of 100 g lentils and 80 g rice each; a tablet of 1 g with 200 mg magnesium.
const dishes = [
    { id: 10, servings: 2, ingredients: [{ ingredientId: LENTILS, grams: 200 }, { ingredientId: RICE, grams: 160 }] },
    { id: 11, servings: 1, ingredients: [{ ingredientId: TABLET, grams: 1 }] },
];
const dal = { dishId: 10, servingsEaten: 1 };
const tablet = { dishId: 11, servingsEaten: 1 };

describe('readMicronutrients', () => {
    it('drops what it cannot read and takes an unclear origin for an estimate', () => {
        expect(readMicronutrients({
            iron: { amount: 2, origin: 'typed' }, zinc: { amount: 0, origin: '?' }, calcium: { amount: -1, origin: 'typed' }, folate: 5, unobtainium: { amount: 1 },
        })).toEqual({ iron: { amount: 2, origin: 'typed' }, zinc: { amount: 0, origin: 'estimate' } });
        expect(readMicronutrients(undefined)).toEqual({});
    });
});

describe('summarizeMicronutrients', () => {
    it('adds up a day, food and supplements apart, and counts the ingredients without a value', () => {
        const summary = summarizeMicronutrients([micronutrientMeals({ lunch: [dal], supplements: [tablet] })], dishes, ingredients);
        expect(summary.ingredientCount).toBe(3);
        expect(summary.nutrients.magnesium).toEqual({ food: 100, supplements: 200, hasEstimate: false, withoutValue: 1 });
        expect(summary.nutrients.iron).toEqual({ food: 6, supplements: null, hasEstimate: true, withoutValue: 2 });
    });

    it('leaves a nutrient nobody has a value for unknown, not 0', () => {
        const { nutrients } = summarizeMicronutrients([micronutrientMeals({ lunch: [dal] })], dishes, ingredients);
        expect(nutrients.vitaminD).toEqual({ food: null, supplements: null, hasEstimate: false, withoutValue: 2 });
    });

    it('averages over the days with meals, with portions and tuning', () => {
        const tuned = { dishId: 10, servingsEaten: 2, tuning: { [String(LENTILS)]: 50 } };
        const days = [micronutrientMeals({ lunch: [dal] }), micronutrientMeals({ lunch: [] }), micronutrientMeals({ dinner: [tuned] })];
        const summary = summarizeMicronutrients(days, dishes, ingredients);
        // 100 g on one day, 2 × 50 g on the other.
        expect(summary.dayCount).toBe(2);
        expect(summary.nutrients.iron.food).toBe(6);
    });

    it('counts one-off meals and those of deleted dishes as not known', () => {
        const summary = summarizeMicronutrients([micronutrientMeals({ lunch: [{ dishId: null }, { dishId: 99 }, dal] })], dishes, ingredients);
        expect(summary.mealsWithoutRecipe).toBe(2);
    });

    it('copes with nothing planned', () => {
        expect(summarizeMicronutrients([[]], dishes, ingredients)).toMatchObject({ dayCount: 0, ingredientCount: 0 });
    });
});

describe('referenceAmount', () => {
    it('goes by sex, and by age where the source does', () => {
        expect(referenceAmount('iron', { gender: 'M', age: 30 })).toBe(11);
        expect(referenceAmount('iron', { gender: 'D', age: 30 })).toBe(11);
        expect(referenceAmount('iron', { gender: 'F', age: 30 })).toBe(16);
        expect(referenceAmount('iron', { gender: 'F', age: 51 })).toBe(11);
        expect(referenceAmount('calcium', { gender: 'F', age: 24 })).toBe(1000);
        expect(referenceAmount('calcium', { gender: 'F', age: 25 })).toBe(950);
    });

    it('has none for minors, nor where it depends on an unknown sex', () => {
        expect(referenceAmount('vitaminD', { gender: 'M', age: 17 })).toBeNull();
        expect(referenceAmount('iron', { gender: null, age: 30 })).toBeNull();
        expect(referenceAmount('vitaminD', { gender: null, age: null })).toBe(15);
    });

    it('names a source for every figure', () => {
        for (const key of MICRONUTRIENT_KEYS) {
            const { reference, upperLimit } = MICRONUTRIENTS[key];
            expect(reference.source).toMatch(/^https:\/\/www\.efsa\.europa\.eu\//);
            if (upperLimit) expect(upperLimit.source).toMatch(/^https:\/\/www\.efsa\.europa\.eu\//);
        }
    });
});

describe('micronutrientStanding', () => {
    const man = { gender: 'M', age: 30 };
    const sum = (food: number | null, supplements: number | null): MicronutrientSum => ({ food, supplements, hasEstimate: false, withoutValue: 0 });

    it('calls an amount low only clearly below the reference, and never an unknown one', () => {
        expect(micronutrientStanding('vitaminC', sum(60, null), man).isLow).toBe(true);
        expect(micronutrientStanding('vitaminC', sum(100, null), man).isLow).toBe(false);
        expect(micronutrientStanding('vitaminC', sum(null, null), man)).toMatchObject({ amount: null, isLow: false });
    });

    it('holds only supplements against a limit for added amounts, else everything', () => {
        expect(micronutrientStanding('magnesium', sum(600, 200), man).passedLimit).toBeNull();
        expect(micronutrientStanding('magnesium', sum(100, 300), man).passedLimit?.amount).toBe(250);
        expect(micronutrientStanding('zinc', sum(15, 15), man).passedLimit?.amount).toBe(25);
        expect(micronutrientStanding('zinc', sum(25, null), man).passedLimit).toBeNull();
        expect(micronutrientStanding('zinc', sum(15, 15), { gender: 'M', age: 16 }).passedLimit).toBeNull();
    });
});
