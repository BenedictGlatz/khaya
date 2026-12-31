import { eatenMealOf, readEatenMeal } from './eatenMeal';
import { mealSugarFibre, readSugarFibre, sugarFibreTargets, sumSugarFibre, summarizeSugarFibre } from './sugarFibre';

const typed = (amount: number) => ({ amount, origin: 'typed' as const });
const estimate = (amount: number) => ({ amount, origin: 'estimate' as const });
const values = { caloriesPer100g: 100, proteinPer100g: 1, carbsPer100g: 20, fatPer100g: 1, pricePerKg: 1 };
const ingredients = [
    { id: 1, ...values, sugarFibre: { sugar: typed(10), fibre: estimate(4) } },
    { id: 2, ...values, sugarFibre: { sugar: typed(0) } },
    { id: 3, ...values },
];
const dish = (id: number, lines: [number, number][], servings = 1) => ({
    id, name: `Dish ${id}`, servings, totalCalories: 100, totalProtein: 1, totalCarbs: 20, totalFat: 1, totalPrice: 1,
    ingredients: lines.map(([ingredientId, grams]) => ({ ingredientId, grams })),
});
const known = dish(10, [[1, 300], [2, 100]], 2);
const unknown = dish(11, [[3, 100]]);

describe('readSugarFibre', () => {
    it('drops what it cannot read, and takes an unclear origin for an estimate', () => {
        expect(readSugarFibre({ sugar: { amount: 0 }, fibre: { amount: -1, origin: 'typed' }, iron: typed(1) })).toEqual({ sugar: estimate(0) });
        expect(readSugarFibre(undefined)).toEqual({});
    });
});

describe('mealSugarFibre', () => {
    it('adds up a dish per portion, and says when a part has no value or is estimated', () => {
        expect(mealSugarFibre({ servingsEaten: 2 }, known, ingredients)).toEqual({
            // A typed 0 is a value, while the second ingredient's fibre is unknown.
            sugar: { amount: 30, hasEstimate: false, isComplete: true },
            fibre: { amount: 12, hasEstimate: true, isComplete: false },
        });
    });

    it('follows the tuned amounts', () => {
        expect(mealSugarFibre({ servingsEaten: 1, tuning: { 1: 50 } }, known, ingredients).sugar?.amount).toBe(5);
    });

    it('never makes a 0 of what is unknown', () => {
        expect(mealSugarFibre({ servingsEaten: 1 }, unknown, ingredients)).toEqual({});
        expect(mealSugarFibre({ servingsEaten: 1 }, undefined, ingredients)).toEqual({});
        expect(mealSugarFibre({ servingsEaten: 1 }, dish(12, []), ingredients)).toEqual({});
        // An ingredient that was deleted leaves a gap.
        expect(mealSugarFibre({}, dish(13, [[1, 100], [99, 100]]), ingredients).sugar).toEqual({ amount: 10, hasEstimate: false, isComplete: false });
    });

    it('takes a one-off meal by its own values', () => {
        const oneOff = { name: 'Döner', calories: 700, protein: 35, carbs: 60, fat: 30, sugarFibre: { sugar: estimate(8) } };
        expect(mealSugarFibre({ servingsEaten: 0.5, oneOff }, undefined, [])).toEqual({ sugar: { amount: 4, hasEstimate: true, isComplete: true } });
        expect(mealSugarFibre({ oneOff: { ...oneOff, sugarFibre: undefined } }, undefined, [])).toEqual({});
    });

    it('goes by the record of an eaten meal, also when it knows nothing', () => {
        const eaten = readEatenMeal(JSON.parse(JSON.stringify(eatenMealOf(known, undefined, ingredients))));
        expect(eaten?.sugarFibre).toEqual({
            sugar: { amount: 15, hasEstimate: false, isComplete: true }, fibre: { amount: 6, hasEstimate: true, isComplete: false },
        });
        const changed = [{ id: 1, ...values, sugarFibre: { sugar: typed(99) } }];
        expect(mealSugarFibre({ servingsEaten: 2, eaten }, known, changed).sugar?.amount).toBe(30);

        const before = eatenMealOf(unknown, undefined, ingredients);
        expect(before).not.toHaveProperty('sugarFibre');
        expect(mealSugarFibre({ eaten: before }, known, ingredients)).toEqual({});
    });
});

describe('the sums of days', () => {
    const planned = (dishId: number | null) => ({ dishId, servingsEaten: 1 });

    it('averages over the days with meals and counts the meals with a gap', () => {
        const days: Record<string, ReturnType<typeof planned>[]>[] = [{ lunch: [planned(10)], dinner: [planned(11)] }, {}, { lunch: [planned(10)] }];
        expect(summarizeSugarFibre(days, [known, unknown], ingredients)).toEqual({
            mealCount: 3,
            sums: {
                sugar: { amount: 15, hasEstimate: false, mealsWithoutValue: 1 },
                fibre: { amount: 6, hasEstimate: true, mealsWithoutValue: 3 },
            },
        });
    });

    it('is unknown when no meal has a value', () => {
        expect(sumSugarFibre([[{}, {}]]).sums.sugar).toEqual({ amount: null, hasEstimate: false, mealsWithoutValue: 2 });
        expect(sumSugarFibre([]).mealCount).toBe(0);
    });
});

describe('sugarFibreTargets', () => {
    it('scales the sugar with the energy target and leaves the fibre', () => {
        expect(sugarFibreTargets(2000, 30)).toEqual({ sugar: 90, fibre: 30 });
        expect(sugarFibreTargets(2600, null)).toEqual({ sugar: 117, fibre: 30 });
    });

    it('has none for minors', () => {
        expect(sugarFibreTargets(2000, 17)).toBeNull();
    });
});
