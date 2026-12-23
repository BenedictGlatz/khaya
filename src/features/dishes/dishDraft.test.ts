import { draftTotals, lineNutrition, parseGrams, toDishInput, toDraftIngredient, toDraftIngredients } from './dishDraft';
import type { Ingredient } from '@core/storage/types';

const chicken: Ingredient = {
    id: 3, name: 'Chicken', gramsPerPackage: 500, gramsInStock: 0, caloriesPer100g: 165, proteinPer100g: 31,
    carbsPer100g: 0, fatPer100g: 3.6, pricePerPackage: 7, pricePerKg: 14, storeSection: null, createdAt: '', updatedAt: '',
};

describe('draft lines', () => {
    it('start at 100 g with the ingredient\'s nutrition', () => {
        expect(toDraftIngredient(chicken)).toMatchObject({ ingredientId: 3, ingredientName: 'Chicken', grams: 100, caloriesPer100g: 165 });
    });

    it('are rebuilt from stored lines, with zero nutrition for a deleted ingredient', () => {
        const lines = toDraftIngredients(
            [{ ingredientId: 3, grams: 250 }, { ingredientId: 99, grams: 40, ingredientName: 'Gone' }],
            [chicken],
        );
        expect(lines[0]).toMatchObject({ ingredientName: 'Chicken', grams: 250, proteinPer100g: 31 });
        expect(lines[1]).toMatchObject({ ingredientName: 'Gone', grams: 40, caloriesPer100g: 0 });
    });
});

describe('nutrition', () => {
    it('scales one line by its grams, price by the kilo price', () => {
        const nutrition = lineNutrition(toDraftIngredient(chicken, 200));
        expect(nutrition.calories).toBeCloseTo(330);
        expect(nutrition.protein).toBeCloseTo(62);
        expect(nutrition.price).toBeCloseTo(2.8);
    });

    it('sums every line', () => {
        const totals = draftTotals([toDraftIngredient(chicken, 100), toDraftIngredient(chicken, 50)]);
        expect(totals.calories).toBeCloseTo(247.5);
        expect(totals.fat).toBeCloseTo(5.4);
    });

    it('is zero for no lines', () => {
        expect(draftTotals([])).toEqual({ calories: 0, protein: 0, carbs: 0, fat: 0, price: 0 });
    });
});

describe('parseGrams', () => {
    it('reads decimals and treats anything else as 0', () => {
        expect(parseGrams('12.5')).toBe(12.5);
        expect(parseGrams('0,33')).toBe(0.33);
        expect(parseGrams('')).toBe(0);
        expect(parseGrams('abc')).toBe(0);
    });
});

describe('toDishInput', () => {
    const lines = [toDraftIngredient(chicken, 150)];

    it('builds the dish with a trimmed name and only id and grams per line', () => {
        expect(toDishInput('  Chicken bowl ', '2', lines)).toEqual({
            dish: { name: 'Chicken bowl', servings: 2, ingredients: [{ ingredientId: 3, grams: 150 }] },
        });
    });

    it('falls back to one serving for anything but a positive whole number', () => {
        for (const servingsText of ['', '0', '-3', 'many']) {
            const result = toDishInput('Bowl', servingsText, lines);
            expect('dish' in result && result.dish.servings).toBe(1);
        }
    });

    it('reports a missing name before missing ingredients', () => {
        expect(toDishInput('   ', '1', [])).toEqual({ problem: 'missingName' });
        expect(toDishInput('Bowl', '1', [])).toEqual({ problem: 'noIngredients' });
    });
});
