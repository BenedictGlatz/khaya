import { formatGrams, parseAmount, tuningRows, withRowGrams } from './mealTuning';
import type { Dish, Ingredient } from '@core/storage/types';

const ingredient = (id: number, name: string): Ingredient => ({
    id, name, caloriesPer100g: 100, proteinPer100g: 10, carbsPer100g: 10, fatPer100g: 1,
    gramsPerPackage: 500, pricePerPackage: 1, pricePerKg: 2, gramsInStock: 0, storeSection: null, createdAt: '', updatedAt: '',
});
const ingredients = [ingredient(1, 'Pasta'), ingredient(2, 'Sauce'), ingredient(3, 'Cheese')];

// Bolognese for 4: 125 g pasta and 200 g sauce a portion.
const bolognese: Dish = {
    id: 7, name: 'Bolognese', servings: 4, totalCalories: 1300, totalProtein: 130, totalCarbs: 130, totalFat: 13, totalPrice: 2.6,
    image: null, mealKind: null, ingredients: [{ ingredientId: 1, grams: 500 }, { ingredientId: 2, grams: 800 }], createdAt: '', updatedAt: '',
};

describe('tuningRows', () => {
    it('lists one portion of the dish when nothing is tuned', () => {
        expect(tuningRows(bolognese, {}, ingredients)).toEqual([
            { ingredientId: 1, name: 'Pasta', dishGrams: 125, grams: 125, isTuned: false },
            { ingredientId: 2, name: 'Sauce', dishGrams: 200, grams: 200, isTuned: false },
        ]);
    });

    it('shows tuned grams, a left-out line at 0 and an added ingredient last', () => {
        expect(tuningRows(bolognese, { 1: 80, 2: 0, 3: 20 }, ingredients)).toEqual([
            { ingredientId: 1, name: 'Pasta', dishGrams: 125, grams: 80, isTuned: true },
            { ingredientId: 2, name: 'Sauce', dishGrams: 200, grams: 0, isTuned: true },
            { ingredientId: 3, name: 'Cheese', dishGrams: null, grams: 20, isTuned: true },
        ]);
    });
});

describe('withRowGrams', () => {
    const [pasta] = tuningRows(bolognese, {}, ingredients);

    it('stores grams that differ from the dish', () => {
        expect(pasta && withRowGrams({}, pasta, 80)).toEqual({ 1: 80 });
        expect(pasta && withRowGrams({}, pasta, 0)).toEqual({ 1: 0 });
    });

    it('forgets a row set back to the dish\'s amount, also when only rounded', () => {
        expect(pasta && withRowGrams({ 1: 80, 2: 150 }, pasta, 125)).toEqual({ 2: 150 });
        expect(pasta && withRowGrams({ 1: 80 }, pasta, 125.3)).toEqual({});
    });
});

describe('formatGrams and parseAmount', () => {
    it('shows whole grams, and one decimal for small amounts', () => {
        expect(formatGrams(266.67, 'de')).toBe('267');
        expect(formatGrams(2.5, 'de')).toBe('2,5');
    });

    it('reads a comma or a point, and refuses what is not an amount', () => {
        expect(parseAmount('80')).toBe(80);
        expect(parseAmount('2,5')).toBe(2.5);
        expect(parseAmount('')).toBeNull();
        expect(parseAmount('-3')).toBeNull();
        expect(parseAmount('abc')).toBeNull();
    });
});
