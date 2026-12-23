import { renderHook, act, waitFor } from '@testing-library/react-native';
import {
    loadAllDishes,
    loadAllIngredients,
    getRawMealPlansForRange,
    bulkUpdateIngredientStock,
    loadSectionNames,
    moveSection,
} from '@core/storage';
import type { Dish, Ingredient } from '@core/storage/types';
import { playChoice, playSound } from '@core/sound';
import { useShoppingCart } from './useShoppingCart';

jest.mock('@core/sound', () => ({ ...jest.requireActual<object>('@core/sound'), playSound: jest.fn(), playChoice: jest.fn() }));

const oats: Ingredient = {
    id: 1, name: 'Oats', gramsPerPackage: 500, gramsInStock: 0, caloriesPer100g: 380, proteinPer100g: 13,
    carbsPer100g: 60, fatPer100g: 7, pricePerPackage: 2, pricePerKg: 4, storeSection: '1', createdAt: '', updatedAt: '',
};
const salt: Ingredient = { ...oats, id: 2, name: 'Salt', gramsInStock: 1000, storeSection: null };
const porridge: Dish = {
    id: 5, name: 'Porridge', servings: 1, totalCalories: 0, totalProtein: 0, totalCarbs: 0, totalFat: 0,
    totalPrice: 0, image: null, mealKind: null, ingredients: [{ ingredientId: 1, grams: 600 }, { ingredientId: 2, grams: 5 }], createdAt: '', updatedAt: '',
};

describe('useShoppingCart', () => {
    beforeEach(() => {
        jest.mocked(getRawMealPlansForRange).mockResolvedValue([{ dishId: 5 }]);
        jest.mocked(loadAllDishes).mockResolvedValue([porridge]);
        jest.mocked(loadAllIngredients).mockResolvedValue([oats, salt]);
        jest.mocked(loadSectionNames).mockResolvedValue({ 1: 'Cereals' });
        jest.mocked(bulkUpdateIngredientStock).mockResolvedValue(true);
    });

    const loadedCart = async () => {
        const hook = renderHook(() => useShoppingCart());
        await act(async () => {
            await hook.result.current.reload();
        });
        return hook;
    };

    it('loads the list for the coming week', async () => {
        const { result } = await loadedCart();
        expect(result.current.loading).toBe(false);
        expect(result.current.items.map(item => item.name)).toEqual(['Oats', 'Salt']);
        expect(result.current.buyableItems.map(item => item.name)).toEqual(['Oats']);
        expect(result.current.inStockCount).toBe(1);
        expect(result.current.sections.map(section => section.customName)).toEqual(['Cereals', null]);
        expect(result.current.dateRange).toMatch(/^\d+\.\d+\. – \d+\.\d+\.$/);
    });

    it('climbs with each tick, ends with the chord, and sounds the purchase only once saved (#450)', async () => {
        jest.mocked(loadAllIngredients).mockResolvedValue([oats, { ...salt, gramsInStock: 0 }]);
        const { result } = await loadedCart();
        act(() => result.current.toggleChecked(1));
        expect(playChoice).toHaveBeenLastCalledWith({ sound: 'tick', rate: 1 });
        act(() => result.current.toggleChecked(2));
        expect(playChoice).toHaveBeenLastCalledWith({ sound: 'done', rate: 1 });
        act(() => result.current.toggleAllChecked());
        expect(playChoice).toHaveBeenLastCalledWith({ sound: 'untick', rate: 1 });

        jest.mocked(playSound).mockClear();
        jest.mocked(bulkUpdateIngredientStock).mockResolvedValueOnce(false);
        await act(async () => { await result.current.purchaseChecked(); });
        expect(playSound).not.toHaveBeenCalled();
        await act(async () => { await result.current.purchaseChecked(); });
        expect(playSound).toHaveBeenCalledWith('purchase');
    });

    it('ticks items one by one and all at once', async () => {
        const { result } = await loadedCart();
        act(() => result.current.toggleChecked(1));
        expect(result.current.isChecked(1)).toBe(true);
        expect(result.current.allBuyableChecked).toBe(true);
        expect(result.current.totalCheckedCost).toBe(4);

        act(() => result.current.toggleAllChecked());
        expect(result.current.checkedItems).toEqual([]);

        act(() => result.current.toggleAllChecked());
        expect(result.current.checkedItems.map(item => item.id)).toEqual([1]);
    });

    it('adds the bought packages to the stock and reloads', async () => {
        const { result } = await loadedCart();
        act(() => result.current.toggleChecked(1));

        let saved = false;
        await act(async () => {
            saved = await result.current.purchaseChecked();
        });

        expect(saved).toBe(true);
        expect(bulkUpdateIngredientStock).toHaveBeenCalledWith([{ id: 1, gramsInStock: 1000 }]);
        await waitFor(() => expect(result.current.checkedItems).toEqual([]));
    });

    it('reports a failed save and keeps the ticks', async () => {
        jest.mocked(bulkUpdateIngredientStock).mockResolvedValue(false);
        const { result } = await loadedCart();
        act(() => result.current.toggleChecked(1));

        let saved = true;
        await act(async () => {
            saved = await result.current.purchaseChecked();
        });

        expect(saved).toBe(false);
        expect(result.current.isChecked(1)).toBe(true);
    });
    it('moves a section to where another one is, keeping the ticks', async () => {
        jest.mocked(loadSectionNames).mockResolvedValue({ 1: 'Cereals', 2: 'Spices', 3: 'Dairy' });
        jest.mocked(moveSection).mockResolvedValue({ 1: 'Dairy', 2: 'Cereals', 3: 'Spices' });
        const { result } = await loadedCart();
        act(() => result.current.toggleChecked(1));

        // Dairy (3) to where Cereals (1) is: the first place.
        await act(async () => {
            expect(await result.current.moveSectionTo('3', '1')).toBe(true);
        });
        expect(moveSection).toHaveBeenCalledWith('3', 0);
        expect(result.current.isChecked(1)).toBe(true);
    });
});
