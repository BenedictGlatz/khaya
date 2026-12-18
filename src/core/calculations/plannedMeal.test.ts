import {
    fromPresetMeal, isTuned, linesNutrition, plannedMealNutrition, plannedMealShoppingLines, toPlannedDishPortions, toPresetMeal, tunedPortionLines,
} from './plannedMeal';
import type { IngredientValues, PlannedDish } from './plannedMeal';

// 100 g pasta: 350 kcal, 12 g protein; 100 g sauce: 50 kcal, 2 g protein; 100 g cheese: 400 kcal.
const PASTA = 1;
const SAUCE = 2;
const CHEESE = 3;
const ingredients: IngredientValues[] = [
    { id: PASTA, caloriesPer100g: 350, proteinPer100g: 12, carbsPer100g: 70, fatPer100g: 2, pricePerKg: 2 },
    { id: SAUCE, caloriesPer100g: 50, proteinPer100g: 2, carbsPer100g: 8, fatPer100g: 1, pricePerKg: 4 },
    { id: CHEESE, caloriesPer100g: 400, proteinPer100g: 25, carbsPer100g: 0, fatPer100g: 33, pricePerKg: 20 },
];

// Bolognese for 4: 500 g pasta and 800 g sauce, 2150 kcal for the whole recipe.
const bolognese: PlannedDish = {
    servings: 4,
    totalCalories: 2150,
    totalProtein: 76,
    totalCarbs: 414,
    totalFat: 18,
    totalPrice: 4.2,
    ingredients: [{ ingredientId: PASTA, grams: 500 }, { ingredientId: SAUCE, grams: 800 }],
};

describe('isTuned', () => {
    it('is true only when some ingredient has its own amount', () => {
        expect(isTuned(undefined)).toBe(false);
        expect(isTuned({})).toBe(false);
        expect(isTuned({ [PASTA]: 80 })).toBe(true);
    });
});

describe('tunedPortionLines', () => {
    it('is the dish divided by its portions when nothing is tuned', () => {
        expect(tunedPortionLines(bolognese, undefined)).toEqual([
            { ingredientId: PASTA, grams: 125 },
            { ingredientId: SAUCE, grams: 200 },
        ]);
    });

    it('takes tuned grams, drops a 0 and appends an added ingredient', () => {
        expect(tunedPortionLines(bolognese, { [PASTA]: 80, [CHEESE]: 20 })).toEqual([
            { ingredientId: PASTA, grams: 80 },
            { ingredientId: SAUCE, grams: 200 },
            { ingredientId: CHEESE, grams: 20 },
        ]);
        expect(tunedPortionLines(bolognese, { [SAUCE]: 0 })).toEqual([{ ingredientId: PASTA, grams: 125 }]);
    });

    it('lets untouched lines follow a changed dish while tuned ones keep their grams', () => {
        const moreSauce = { ...bolognese, ingredients: [{ ingredientId: PASTA, grams: 600 }, { ingredientId: SAUCE, grams: 1000 }] };
        expect(tunedPortionLines(moreSauce, { [PASTA]: 80 })).toEqual([
            { ingredientId: PASTA, grams: 80 },
            { ingredientId: SAUCE, grams: 250 },
        ]);
    });
});

describe('linesNutrition', () => {
    it('adds up the lines and skips unknown ingredients', () => {
        const result = linesNutrition([{ ingredientId: PASTA, grams: 200 }, { ingredientId: 99, grams: 100 }], ingredients);
        expect(result.calories).toBeCloseTo(700);
        expect(result.protein).toBeCloseTo(24);
        expect(result.price).toBeCloseTo(0.4);
    });
});

describe('plannedMealNutrition', () => {
    it('scales a plain dish by its stored totals', () => {
        expect(plannedMealNutrition({ servingsEaten: 2 }, bolognese, ingredients).calories).toBeCloseTo(1075);
    });

    it('works out a tuned dish from its lines, times the portions', () => {
        // 80 g pasta (280 kcal) + 200 g sauce (100 kcal) = 380 kcal a portion.
        const result = plannedMealNutrition({ servingsEaten: 1.5, tuning: { [PASTA]: 80 } }, bolognese, ingredients);
        expect(result.calories).toBeCloseTo(570);
        expect(result.protein).toBeCloseTo((9.6 + 4) * 1.5);
    });

    it('takes a one-off meal by its own values, at no cost', () => {
        const oneOff = { name: 'Döner', calories: 700, protein: 35, carbs: 60, fat: 30 };
        expect(plannedMealNutrition({ servingsEaten: 1, oneOff }, undefined, ingredients))
            .toEqual({ calories: 700, protein: 35, carbs: 60, fat: 30, price: 0 });
        expect(plannedMealNutrition({ servingsEaten: 0.5, oneOff }, undefined, ingredients).calories).toBe(350);
    });

    it('counts nothing for a deleted dish', () => {
        expect(plannedMealNutrition({ servingsEaten: 1 }, undefined, ingredients).calories).toBe(0);
    });
});

describe('toPlannedDishPortions', () => {
    it('leaves out one portion and an empty tuning', () => {
        expect(toPlannedDishPortions(7, 1, {})).toEqual({ dishId: 7 });
        expect(toPlannedDishPortions(7, undefined, undefined)).toEqual({ dishId: 7 });
    });

    it('keeps other portions and a tuning', () => {
        expect(toPlannedDishPortions(7, 2.5, { [PASTA]: 80 })).toEqual({ dishId: 7, servingsEaten: 2.5, tuning: { [PASTA]: 80 } });
    });
});

describe('plannedMealShoppingLines', () => {
    it('is the planned portions of the recipe, not the whole recipe', () => {
        expect(plannedMealShoppingLines({}, bolognese)).toEqual([
            { ingredientId: PASTA, grams: 125 },
            { ingredientId: SAUCE, grams: 200 },
        ]);
        expect(plannedMealShoppingLines({ servingsEaten: 4 }, bolognese)).toEqual(bolognese.ingredients);
    });

    it('buys the tuned amounts per planned portion', () => {
        expect(plannedMealShoppingLines({ servingsEaten: 2, tuning: { [PASTA]: 80 } }, bolognese)).toEqual([
            { ingredientId: PASTA, grams: 160 },
            { ingredientId: SAUCE, grams: 400 },
        ]);
    });

    it('needs nothing for a one-off meal', () => {
        expect(plannedMealShoppingLines({ oneOff: { name: 'Döner', calories: 700, protein: 35, carbs: 60, fat: 30 } }, undefined)).toEqual([]);
    });
});

describe('toPresetMeal and fromPresetMeal', () => {
    const doener = { name: 'Döner', calories: 700, protein: 35, carbs: 60, fat: 30 };

    it('keeps one plain portion as a bare dish id, as presets always held', () => {
        expect(toPresetMeal({ dishId: 7, servingsEaten: 1 })).toBe(7);
        expect(fromPresetMeal(7)).toEqual({ dishId: 7, servingsEaten: 1 });
    });

    it('keeps portions, tuning and one-off meals as details', () => {
        expect(toPresetMeal({ dishId: 7, servingsEaten: 1.5, tuning: { [PASTA]: 80 } }))
            .toEqual({ dishId: 7, servingsEaten: 1.5, tuning: { [PASTA]: 80 } });
        expect(toPresetMeal({ dishId: null, servingsEaten: 1, oneOff: doener })).toEqual({ oneOff: doener });
        expect(fromPresetMeal({ dishId: 7, servingsEaten: 1.5, tuning: { [PASTA]: 80 } }))
            .toEqual({ dishId: 7, servingsEaten: 1.5, tuning: { [PASTA]: 80 } });
        expect(fromPresetMeal({ oneOff: doener, servingsEaten: 0.5 })).toEqual({ dishId: null, servingsEaten: 0.5, oneOff: doener });
    });

    it('skips what it cannot read', () => {
        expect(toPresetMeal({ dishId: null, servingsEaten: 1 })).toBeNull();
        expect(fromPresetMeal('7')).toBeNull();
        expect(fromPresetMeal({ servingsEaten: 2 })).toBeNull();
        expect(fromPresetMeal(0)).toBeNull();
    });
});
