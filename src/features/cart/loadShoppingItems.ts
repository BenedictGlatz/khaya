import { getRawMealPlansForRange, loadAllDishes, loadAllIngredients } from '@core/storage';
import { CART_DAYS_AHEAD, buildShoppingItems, getUpcomingDates } from '@core/calculations';
import type { ShoppingItem } from '@core/calculations';

/** The shopping list for the coming days, and the days it is for. */
export interface UpcomingShopping {
    dates: string[];
    items: ShoppingItem[];
}

/**
 * Works out what the meals planned for the coming days need, and what of it is to buy.
 * @returns The days and the items, those the stock covers included
 */
export const loadShoppingItems = async (): Promise<UpcomingShopping> => {
    const dates = getUpcomingDates(new Date(), CART_DAYS_AHEAD);
    const [plannedDishes, dishes, ingredients] = await Promise.all([
        getRawMealPlansForRange(dates[0] ?? '', dates[dates.length - 1] ?? ''), loadAllDishes(), loadAllIngredients(),
    ]);
    return { dates, items: buildShoppingItems(plannedDishes, dishes, ingredients) };
};
