// Ticking meals off takes their ingredients from the stock, unticking puts them back (#245).
import { bulkUpdateIngredientStockInDB, loadAllDishesFromDB, loadAllIngredientsFromDB, setMealsConsumedInDB } from '../database';
import type { Dish, Ingredient } from '../types';
import { setMealsConsumed } from './mealPlans';

jest.mock('../database', () => ({
    setMealsConsumedInDB: jest.fn(),
    loadAllDishesFromDB: jest.fn(),
    loadAllIngredientsFromDB: jest.fn(),
    bulkUpdateIngredientStockInDB: jest.fn(() => Promise.resolve(true)),
}));
jest.mock('./ensureDb', () => ({ ensureDbInitialized: jest.fn(() => Promise.resolve()) }));

// Bolognese for 4: 500 g pasta and 800 g sauce; 1000 g pasta and 300 g sauce in stock.
const bolognese = {
    id: 7, name: 'Bolognese', servings: 4, ingredients: [{ ingredientId: 1, grams: 500 }, { ingredientId: 2, grams: 800 }],
} as unknown as Dish;
const stocked = (id: number, gramsInStock: number): Ingredient => ({ id, name: `#${id}`, gramsInStock } as unknown as Ingredient);

beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(loadAllDishesFromDB).mockResolvedValue([bolognese]);
    jest.mocked(loadAllIngredientsFromDB).mockResolvedValue([stocked(1, 1000), stocked(2, 300)]);
});

describe('setMealsConsumed', () => {
    it('takes what the ticked meals use from the stock, never below 0', async () => {
        jest.mocked(setMealsConsumedInDB).mockResolvedValue([{ dishId: 7, servingsEaten: 4 }]);
        expect(await setMealsConsumed(['e1', 'e2'], true)).toBe(true);
        expect(setMealsConsumedInDB).toHaveBeenCalledWith(['e1', 'e2'], true);
        expect(bulkUpdateIngredientStockInDB).toHaveBeenCalledWith([{ id: 1, gramsInStock: 500 }, { id: 2, gramsInStock: 0 }]);
    });

    it('puts the amounts back when meals are unticked', async () => {
        jest.mocked(setMealsConsumedInDB).mockResolvedValue([{ dishId: 7, servingsEaten: 4 }]);
        expect(await setMealsConsumed(['e1'], false)).toBe(true);
        expect(bulkUpdateIngredientStockInDB).toHaveBeenCalledWith([{ id: 1, gramsInStock: 1500 }, { id: 2, gramsInStock: 1100 }]);
    });

    it('leaves the stock alone when no tick changed, and reports a failed save', async () => {
        jest.mocked(setMealsConsumedInDB).mockResolvedValue([]);
        expect(await setMealsConsumed(['e1'], true)).toBe(true);
        jest.mocked(setMealsConsumedInDB).mockResolvedValue(false);
        expect(await setMealsConsumed(['e1'], true)).toBe(false);
        expect(loadAllDishesFromDB).not.toHaveBeenCalled();
        expect(bulkUpdateIngredientStockInDB).not.toHaveBeenCalled();
    });
});
