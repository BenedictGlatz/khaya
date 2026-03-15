import { FOOD_DATABASE, getFoodsByCategory, getAllFoods, calculateMealTotals } from '../../data/foodDatabase';

describe('getFoodsByCategory', () => {
    it('returns only breakfast items for "breakfast"', () => {
        const result = getFoodsByCategory('breakfast');
        expect(result.length).toBeGreaterThan(0);
        result.forEach(food => {
            expect(food.category).toBe('breakfast');
        });
    });

    it('returns only snack items for "snack"', () => {
        const result = getFoodsByCategory('snack');
        expect(result.length).toBeGreaterThan(0);
        result.forEach(food => {
            expect(food.category).toBe('snack');
        });
    });

    it('returns empty array for unknown category', () => {
        expect(getFoodsByCategory('dessert')).toEqual([]);
    });
});

describe('getAllFoods', () => {
    it('returns all foods in the database', () => {
        const result = getAllFoods();
        expect(result.length).toBe(Object.keys(FOOD_DATABASE).length);
    });

    it('each food has required nutritional properties', () => {
        getAllFoods().forEach(food => {
            expect(food).toHaveProperty('id');
            expect(food).toHaveProperty('name');
            expect(food).toHaveProperty('calories');
            expect(food).toHaveProperty('protein');
            expect(food).toHaveProperty('carbs');
            expect(food).toHaveProperty('fat');
        });
    });
});

describe('calculateMealTotals', () => {
    it('sums calories and macros for given food IDs', () => {
        const totals = calculateMealTotals(['muesli', 'eggs']);
        expect(totals.calories).toBe(FOOD_DATABASE.muesli.calories + FOOD_DATABASE.eggs.calories);
        expect(totals.protein).toBe(FOOD_DATABASE.muesli.protein + FOOD_DATABASE.eggs.protein);
        expect(totals.carbs).toBe(FOOD_DATABASE.muesli.carbs + FOOD_DATABASE.eggs.carbs);
        expect(totals.fat).toBe(FOOD_DATABASE.muesli.fat + FOOD_DATABASE.eggs.fat);
    });

    it('returns zeros for an empty array', () => {
        const totals = calculateMealTotals([]);
        expect(totals).toEqual({ calories: 0, protein: 0, carbs: 0, fat: 0 });
    });

    it('ignores invalid food IDs', () => {
        const totals = calculateMealTotals(['muesli', 'nonexistent_food']);
        expect(totals.calories).toBe(FOOD_DATABASE.muesli.calories);
    });

    it('handles a single food ID', () => {
        const totals = calculateMealTotals(['salad']);
        expect(totals.calories).toBe(FOOD_DATABASE.salad.calories);
        expect(totals.protein).toBe(FOOD_DATABASE.salad.protein);
    });
});
