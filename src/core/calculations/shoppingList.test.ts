import {
    buildShoppingItems,
    formatDateRange,
    getUpcomingDates,
    groupBySection,
    stockAfterPurchase,
    UNSECTIONED_KEY,
} from './shoppingList';
import type { ShoppingItem } from './shoppingList';
import type { Dish, Ingredient } from '@core/storage/types';

const ingredient = (overrides: Partial<Ingredient> & Pick<Ingredient, 'id' | 'name'>): Ingredient => ({
    gramsPerPackage: 500,
    gramsInStock: 0,
    caloriesPer100g: 100,
    proteinPer100g: 10,
    carbsPer100g: 10,
    fatPer100g: 1,
    pricePerPackage: 2,
    pricePerKg: 4,
    storeSection: null,
    createdAt: '',
    updatedAt: '',
    ...overrides,
});

const dish = (id: number, ingredients: Dish['ingredients']): Dish => ({
    id,
    name: `Dish ${id}`,
    servings: 1,
    image: null, mealKind: null,
    totalCalories: 0,
    totalProtein: 0,
    totalCarbs: 0,
    totalFat: 0,
    totalPrice: 0,
    ingredients,
    createdAt: '',
    updatedAt: '',
});

describe('dates', () => {
    it('lists the given number of consecutive days', () => {
        const dates = getUpcomingDates(new Date('2026-03-30T12:00:00Z'), 4);
        expect(dates).toEqual(['2026-03-30', '2026-03-31', '2026-04-01', '2026-04-02']);
    });

    it('names the local day, also just after local midnight', () => {
        expect(getUpcomingDates(new Date(2026, 0, 5, 0, 30), 1)).toEqual(['2026-01-05']);
    });

    it('formats a range as day.month. – day.month.', () => {
        expect(formatDateRange(['2026-03-07', '2026-03-08', '2026-03-13'])).toBe('7.3. – 13.3.');
    });

    it('formats no dates as an empty string', () => {
        expect(formatDateRange([])).toBe('');
    });
});

describe('buildShoppingItems', () => {
    // Planned dishes without tuning, by id.
    const planned = (...dishIds: number[]) => dishIds.map(dishId => ({ dishId }));
    const rice = ingredient({ id: 1, name: 'Rice', gramsPerPackage: 1000, pricePerPackage: 3 });
    const chicken = ingredient({ id: 2, name: 'Chicken', gramsPerPackage: 500, gramsInStock: 200, pricePerPackage: 6 });
    const dishes = [
        dish(10, [{ ingredientId: 1, grams: 300 }, { ingredientId: 2, grams: 400 }]),
        dish(11, [{ ingredientId: 1, grams: 800 }]),
    ];

    it('sums grams over every planned dish, counting a dish planned twice twice', () => {
        const items = buildShoppingItems(planned(10, 10, 11), dishes, [rice, chicken]);
        const riceItem = items.find(item => item.id === 1);
        expect(riceItem?.totalGrams).toBe(300 + 300 + 800);
    });

    it('subtracts the stock and rounds up to whole packages', () => {
        const items = buildShoppingItems(planned(10, 10), dishes, [rice, chicken]);
        const chickenItem = items.find(item => item.id === 2);
        // 800 g needed, 200 g in stock -> 600 g missing -> 2 packages of 500 g at 6 €
        expect(chickenItem).toMatchObject({ neededGrams: 600, packagesToBuy: 2, estimatedCost: 12 });
    });

    it('buys nothing when the stock covers the need', () => {
        const stocked = { ...rice, gramsInStock: 5000 };
        const items = buildShoppingItems(planned(11), dishes, [stocked]);
        expect(items[0]).toMatchObject({ neededGrams: 0, packagesToBuy: 0, estimatedCost: 0 });
    });

    it('counts a tuned dish with its tuned amounts, scaled to the recipe', () => {
        // Dish 10 serves 1 here (see dish()), so 150 g rice a portion is 150 g in all.
        const items = buildShoppingItems([{ dishId: 10, tuning: { '1': 150 } }], dishes, [rice, chicken]);
        expect(items.find(item => item.id === 1)?.totalGrams).toBe(150);
        expect(items.find(item => item.id === 2)?.totalGrams).toBe(400);
    });

    it('skips deleted dishes and deleted ingredients', () => {
        const items = buildShoppingItems(planned(10, 99), dishes, [rice]);
        expect(items.map(item => item.id)).toEqual([1]);
    });
});

describe('groupBySection', () => {
    const item = (id: number, storeSection: string | null): ShoppingItem => ({
        id,
        name: `Item ${id}`,
        totalGrams: 100,
        gramsInStock: 0,
        neededGrams: 100,
        gramsPerPackage: 100,
        packagesToBuy: 1,
        estimatedCost: 1,
        storeSection,
        pricePerPackage: 1,
    });

    it('orders sections numerically and puts unsectioned items last', () => {
        const sections = groupBySection([item(1, null), item(2, '10'), item(3, '2'), item(4, '2')], { 2: 'Dairy' });
        expect(sections.map(section => section.key)).toEqual(['2', '10', UNSECTIONED_KEY]);
        expect(sections[0]).toMatchObject({ customName: 'Dairy' });
        expect(sections[0]?.items.map(entry => entry.id)).toEqual([3, 4]);
        expect(sections[1]?.customName).toBeNull();
    });

    it('leaves out the unsectioned group when every item has a section', () => {
        expect(groupBySection([item(1, '1')], {}).map(section => section.key)).toEqual(['1']);
    });
});

describe('stockAfterPurchase', () => {
    it('adds the bought packages to the stock', () => {
        const bought: ShoppingItem = {
            id: 7, name: 'Oats', totalGrams: 900, gramsInStock: 100, neededGrams: 800,
            gramsPerPackage: 500, packagesToBuy: 2, estimatedCost: 4, storeSection: null, pricePerPackage: 2,
        };
        expect(stockAfterPurchase([bought])).toEqual([{ id: 7, gramsInStock: 1100 }]);
    });
});
