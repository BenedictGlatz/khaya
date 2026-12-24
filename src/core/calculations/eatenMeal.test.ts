import { eatenMealOf, eatenRecordAfter, isSameTuning, readEatenMeal, recordToShow } from './eatenMeal';
import { plannedMealNutrition } from './plannedMeal';

const pasta = { id: 1, caloriesPer100g: 350, proteinPer100g: 12, carbsPer100g: 70, fatPer100g: 2, pricePerKg: 2 };
// Three portions, so one portion has endless decimals.
const dish = {
    name: 'Pasta', servings: 3, totalCalories: 1000, totalProtein: 40, totalCarbs: 200, totalFat: 10, totalPrice: 1,
    ingredients: [{ ingredientId: 1, grams: 300 }],
};
const record = { name: 'Pasta', calories: 333.33, protein: 13.33, carbs: 66.67, fat: 3.33, price: 0.33 };

describe('the record of an eaten meal', () => {
    it('holds the name and one portion, rounded', () => {
        expect(eatenMealOf(dish, undefined, [])).toEqual(record);
    });

    it('follows the amounts of a tuned meal', () => {
        expect(eatenMealOf(dish, { 1: 200 }, [pasta])).toMatchObject({ calories: 700, protein: 24, price: 0.4 });
    });

    it('counts instead of the dish, for the portions eaten', () => {
        expect(plannedMealNutrition({ servingsEaten: 2, eaten: record }, { ...dish, totalCalories: 9 }, []).calories).toBeCloseTo(666.66);
    });

    it('is made on ticking, dropped on unticking, and kept when the dish is gone', () => {
        expect(eatenRecordAfter(true, undefined, dish, undefined, [])).toEqual(record);
        expect(eatenRecordAfter(false, record, dish, undefined, [])).toBeUndefined();
        expect(eatenRecordAfter(false, record, undefined, undefined, [])).toBe(record);
    });

    it('is shown for an eaten meal, and for a planned one only without its dish', () => {
        expect(recordToShow(record, true, true)).toEqual(record);
        expect(recordToShow(record, false, true)).toBeUndefined();
        expect(recordToShow(record, false, false)).toEqual(record);
    });

    it('is ignored when it cannot be read', () => {
        for (const broken of [undefined, null, 'x', {}, { ...record, name: 1 }, { ...record, fat: '3' }, { ...record, price: NaN }]) {
            expect(readEatenMeal(broken)).toBeUndefined();
        }
    });
});

describe('isSameTuning', () => {
    it('compares the grams, with none being the same as empty', () => {
        expect(isSameTuning(null, undefined)).toBe(true);
        expect(isSameTuning({}, null)).toBe(true);
        expect(isSameTuning({ 1: 80 }, { 1: 80 })).toBe(true);
        expect(isSameTuning({ 1: 80 }, { 1: 90 })).toBe(false);
        expect(isSameTuning({ 1: 80 }, { 2: 80 })).toBe(false);
        expect(isSameTuning({ 1: 80 }, { 1: 80, 2: 0 })).toBe(false);
    });
});
