// The dish list grouped by the meal each dish belongs to (#243): the one the
// user filed it under (#341), else the one it is usually planned for (see
// `mainMealOf` in `@shared/useUsualMeals`). Pure, no React.
import type { Dish } from '@core/storage/types';
import type { MealArtKind } from '@shared/MealArt';
import { mainMealOf } from '@shared/useUsualMeals';

/** A group of the dish list: a meal of the day, or the dishes never planned. */
export type DishGroupKey = MealArtKind | 'unplanned';

/** The order of the groups on the page, and of the filter chips. */
export const DISH_GROUP_ORDER: readonly DishGroupKey[] = ['breakfast', 'lunch', 'dinner', 'snack', 'supplements', 'unplanned'];

/** One group of the dish list. */
export interface DishGroup {
    key: DishGroupKey;
    dishes: Dish[];
}

/**
 * The dishes grouped by their main meal, in the order of the day, the ones
 * neither filed nor planned last. Empty groups are left out; each group keeps the dishes'
 * order.
 * @param dishes - The dishes to group
 * @param usualMeals - Each dish's usual meal, from `usualMealOfDishes`
 * @returns The non-empty groups
 */
export const groupDishesByMeal = (dishes: readonly Dish[], usualMeals: ReadonlyMap<number, MealArtKind>): DishGroup[] => {
    const groups: DishGroup[] = [];
    for (const key of DISH_GROUP_ORDER) {
        const inGroup = dishes.filter(dish => (mainMealOf(dish, usualMeals) ?? 'unplanned') === key);
        if (inGroup.length > 0) groups.push({ key, dishes: inGroup });
    }
    return groups;
};
