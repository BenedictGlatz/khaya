/**
 * How eating planned meals changes the ingredients' stock (#245). A planned
 * dish takes from the stock exactly what the shopping list buys for it (its
 * planned portions, tuned ones with their tuned amounts: `plannedMealShoppingLines`), so
 * buying and eating balance out. One-off meals take nothing. Unticking a meal
 * puts its amounts back. Free of storage, so the app and the MCP server share it.
 */
import { plannedMealShoppingLines } from './plannedMeal';
import type { Dish, Ingredient, PlannedDishUse, StockUpdate } from '@core/storage/types';

// One decimal of a gram is plenty, and keeps sums free of floating-point dust.
const roundToTenth = (value: number): number => Math.round(value * 10) / 10;

/**
 * The grams each ingredient loses when these meals are eaten.
 * @param meals - The planned dishes, with their tuning
 * @param dishes - All dishes
 * @returns Ingredient id → grams, over all meals
 */
export const gramsUsedByMeals = (meals: readonly PlannedDishUse[], dishes: readonly Dish[]): Map<number, number> => {
    const dishesById = new Map(dishes.map(dish => [dish.id, dish]));
    const grams = new Map<number, number>();
    for (const meal of meals) {
        const dish = dishesById.get(meal.dishId);
        if (!dish) continue;
        for (const line of plannedMealShoppingLines(meal, dish)) {
            grams.set(line.ingredientId, (grams.get(line.ingredientId) ?? 0) + line.grams);
        }
    }
    return grams;
};

/**
 * The new stock of every ingredient these meals use, after they were ticked
 * off as eaten (taken out, never below 0) or unticked again (put back).
 * @param meals - The planned dishes whose tick changed
 * @param dishes - All dishes
 * @param ingredients - All ingredients, with their stock now
 * @param eaten - True when the meals were ticked off, false when unticked
 * @returns One update per ingredient whose stock changes
 */
export const stockAfterMeals = (
    meals: readonly PlannedDishUse[],
    dishes: readonly Dish[],
    ingredients: readonly Ingredient[],
    eaten: boolean,
): StockUpdate[] => {
    const ingredientsById = new Map(ingredients.map(ingredient => [ingredient.id, ingredient]));
    const updates: StockUpdate[] = [];
    for (const [ingredientId, grams] of gramsUsedByMeals(meals, dishes)) {
        const ingredient = ingredientsById.get(ingredientId);
        if (!ingredient) continue;
        const stock = ingredient.gramsInStock || 0;
        const next = eaten ? Math.max(0, stock - grams) : stock + grams;
        if (next !== stock) updates.push({ id: ingredientId, gramsInStock: roundToTenth(next) });
    }
    return updates;
};
