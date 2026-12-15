/**
 * Which dishes use some ingredients, free of React: the ingredient list asks
 * before deleting ingredients that dishes still use, since those dishes would
 * then point at an ingredient that is gone (no name, no values).
 */
import type { Dish } from '@core/storage/types';

/** How many dish names the warning lists before it says "and N more". */
export const MAX_NAMED_DISHES = 3;

/**
 * The dishes that use at least one of the given ingredients, in the order given.
 * @param ingredientIds - The ingredients about to be deleted
 * @param dishes - All dishes
 * @returns The dishes using one or more of them
 */
export const dishesUsing = (ingredientIds: readonly number[], dishes: readonly Dish[]): Dish[] => {
    const wanted = new Set(ingredientIds);
    const using: Dish[] = [];
    for (const dish of dishes) {
        if (dish.ingredients.some(line => wanted.has(line.ingredientId))) using.push(dish);
    }
    return using;
};

/**
 * The dish names for the warning: the first few, and how many more there are.
 * @param dishes - The dishes using the ingredients
 * @returns The names to show and the count of the rest
 */
export const namedDishes = (dishes: readonly Dish[]): { names: string; more: number } => ({
    names: dishes.slice(0, MAX_NAMED_DISHES).map(dish => dish.name).join(', '),
    more: Math.max(0, dishes.length - MAX_NAMED_DISHES),
});
