import { mealEntryNutrition, normalizeServings, sumNutrition } from './mealNutrition';

// The running example: one pan of lasagne, 3200 kcal of ingredients, feeds 4.
const lasagne = {
    servings: 4,
    totalCalories: 3200,
    totalProtein: 200,
    totalCarbs: 320,
    totalFat: 120,
    totalPrice: 12,
};

describe('normalizeServings', () => {
    it('passes through a usable number', () => {
        expect(normalizeServings(2)).toBe(2);
        expect(normalizeServings(0.5)).toBe(0.5);
    });

    it('accepts numeric strings, as they arrive from text inputs', () => {
        expect(normalizeServings('1.5')).toBe(1.5);
    });

    it('falls back when the value is missing, zero, negative or not a number', () => {
        expect(normalizeServings(undefined)).toBe(1);
        expect(normalizeServings(null)).toBe(1);
        expect(normalizeServings(0)).toBe(1);
        expect(normalizeServings(-3)).toBe(1);
        expect(normalizeServings('abc')).toBe(1);
    });

    it('honours an explicit fallback', () => {
        expect(normalizeServings(0, 7)).toBe(7);
    });
});

describe('mealEntryNutrition', () => {
    it('returns one portion by default, not the whole recipe', () => {
        expect(mealEntryNutrition(lasagne)).toEqual({
            calories: 800, protein: 50, carbs: 80, fat: 30, price: 3,
        });
    });

    it('scales to the portions actually eaten', () => {
        expect(mealEntryNutrition(lasagne, 2).calories).toBe(1600);
        expect(mealEntryNutrition(lasagne, 0.5).calories).toBe(400);
    });

    it('eating every portion equals the whole recipe', () => {
        expect(mealEntryNutrition(lasagne, 4).calories).toBe(3200);
    });

    it('treats a recipe with no servings as yielding one portion', () => {
        // Guards against dividing by zero and returning Infinity.
        expect(mealEntryNutrition({ ...lasagne, servings: 0 }).calories).toBe(3200);
        expect(mealEntryNutrition({ ...lasagne, servings: undefined }).calories).toBe(3200);
    });

    it('reads snake_case totals as they come straight off a SQLite row', () => {
        const row = {
            servings: 2, total_calories: 500, total_protein: 40,
            total_carbs: 50, total_fat: 10, total_price: 4,
        };
        expect(mealEntryNutrition(row)).toEqual({
            calories: 250, protein: 20, carbs: 25, fat: 5, price: 2,
        });
    });

    it('returns zeroes for a missing dish rather than throwing', () => {
        expect(mealEntryNutrition(null)).toEqual({
            calories: 0, protein: 0, carbs: 0, fat: 0, price: 0,
        });
    });

    it('treats absent nutrient fields as zero', () => {
        expect(mealEntryNutrition({ servings: 1 })).toEqual({
            calories: 0, protein: 0, carbs: 0, fat: 0, price: 0,
        });
    });
});

describe('sumNutrition', () => {
    it('adds entries together', () => {
        const total = sumNutrition([
            { calories: 800, protein: 50, carbs: 80, fat: 30, price: 3 },
            { calories: 200, protein: 10, carbs: 20, fat: 5, price: 1 },
        ]);
        expect(total).toEqual({ calories: 1000, protein: 60, carbs: 100, fat: 35, price: 4 });
    });

    it('returns zeroes for an empty or missing list', () => {
        const zero = { calories: 0, protein: 0, carbs: 0, fat: 0, price: 0 };
        expect(sumNutrition([])).toEqual(zero);
        expect(sumNutrition(undefined)).toEqual(zero);
    });

    it('skips null entries and missing fields', () => {
        expect(sumNutrition([null, { calories: 5 }])).toEqual({
            calories: 5, protein: 0, carbs: 0, fat: 0, price: 0,
        });
    });
});
