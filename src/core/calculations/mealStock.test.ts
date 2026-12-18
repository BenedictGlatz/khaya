import type { Dish, Ingredient } from '@core/storage/types';
import { gramsUsedByMeals, stockAfterMeals } from './mealStock';

const PASTA = 1;
const SAUCE = 2;
const CHEESE = 3;

// Bolognese for 4: 500 g pasta and 800 g sauce.
const bolognese = {
    id: 7, name: 'Bolognese', servings: 4,
    ingredients: [{ ingredientId: PASTA, grams: 500 }, { ingredientId: SAUCE, grams: 800 }],
} as unknown as Dish;

const ingredient = (id: number, gramsInStock: number): Ingredient => ({ id, name: `#${id}`, gramsInStock } as unknown as Ingredient);

describe('gramsUsedByMeals', () => {
    it('takes the planned portions, as the shopping list buys them, and sums meals', () => {
        expect(gramsUsedByMeals([{ dishId: 7 }, { dishId: 7, servingsEaten: 3 }], [bolognese])).toEqual(new Map([[PASTA, 500], [SAUCE, 800]]));
    });

    it('takes tuned amounts per portion, and skips deleted dishes', () => {
        // Per portion: 100 g pasta instead of 125, no sauce, 30 g cheese added; times 2 portions.
        const tuned = { dishId: 7, servingsEaten: 2, tuning: { [String(PASTA)]: 100, [String(SAUCE)]: 0, [String(CHEESE)]: 30 } };
        expect(gramsUsedByMeals([tuned, { dishId: 99 }], [bolognese])).toEqual(new Map([[PASTA, 200], [CHEESE, 60]]));
    });
});

describe('stockAfterMeals', () => {
    const ingredients = [ingredient(PASTA, 1200), ingredient(SAUCE, 300), ingredient(CHEESE, 0)];

    it('takes the eaten amounts out of the stock, never below 0', () => {
        expect(stockAfterMeals([{ dishId: 7, servingsEaten: 4 }], [bolognese], ingredients, true)).toEqual([
            { id: PASTA, gramsInStock: 700 },
            { id: SAUCE, gramsInStock: 0 },
        ]);
    });

    it('puts the amounts back when a meal is unticked', () => {
        expect(stockAfterMeals([{ dishId: 7 }], [bolognese], ingredients, false)).toEqual([
            { id: PASTA, gramsInStock: 1325 },
            { id: SAUCE, gramsInStock: 500 },
        ]);
    });

    it('leaves out ingredients whose stock does not change, or that are gone', () => {
        const withCheese = { dishId: 7, tuning: { [String(PASTA)]: 0, [String(SAUCE)]: 0, [String(CHEESE)]: 30, '42': 10 } };
        expect(stockAfterMeals([withCheese], [bolognese], ingredients, true)).toEqual([]);
        expect(stockAfterMeals([], [bolognese], ingredients, true)).toEqual([]);
    });
});
