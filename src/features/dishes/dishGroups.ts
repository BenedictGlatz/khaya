// Which meal of the day each dish belongs to, and the dish list grouped by it
// (#243). A dish has no meal of its own (the user plans it wherever they
// like), so it belongs to the meal it is planned for most often. Pure, no React.
import type { Dish, WeekMealPlan } from '@core/storage/types';
import { mealArtKindOf } from '@shared/MealArt';
import type { MealArtKind } from '@shared/MealArt';

/** A group of the dish list: a meal of the day, or the dishes never planned. */
export type DishGroupKey = MealArtKind | 'unplanned';

/** The order of the groups on the page, and of the filter chips. */
export const DISH_GROUP_ORDER: readonly DishGroupKey[] = ['breakfast', 'lunch', 'dinner', 'snack', 'unplanned'];

/** One group of the dish list. */
export interface DishGroup {
    key: DishGroupKey;
    dishes: Dish[];
}

/**
 * The meal each planned dish is planned for most often. A tie goes to the
 * earlier meal of the day.
 * @param plan - Planned meals, by day and slot
 * @returns The meal of each dish id that appears in the plan
 */
export const usualMealOfDishes = (plan: WeekMealPlan): Map<number, MealArtKind> => {
    // How often each dish is planned for each meal.
    const counts = new Map<number, Map<MealArtKind, number>>();
    for (const day of Object.values(plan)) {
        for (const [slot, entries] of Object.entries(day)) {
            const meal = mealArtKindOf(slot);
            for (const entry of entries) {
                if (entry.dishId === null) continue;
                const ofDish = counts.get(entry.dishId) ?? new Map<MealArtKind, number>();
                ofDish.set(meal, (ofDish.get(meal) ?? 0) + 1);
                counts.set(entry.dishId, ofDish);
            }
        }
    }

    const usual = new Map<number, MealArtKind>();
    for (const [dishId, ofDish] of counts) {
        let best: MealArtKind | null = null;
        let bestCount = 0;
        for (const meal of DISH_GROUP_ORDER) {
            if (meal === 'unplanned') continue;
            const count = ofDish.get(meal) ?? 0;
            if (count > bestCount) {
                best = meal;
                bestCount = count;
            }
        }
        if (best) usual.set(dishId, best);
    }
    return usual;
};

/**
 * The dishes grouped by their usual meal, in the order of the day, the never
 * planned ones last. Empty groups are left out; each group keeps the dishes'
 * order.
 * @param dishes - The dishes to group
 * @param usualMeals - Each dish's usual meal, from {@link usualMealOfDishes}
 * @returns The non-empty groups
 */
export const groupDishesByMeal = (dishes: readonly Dish[], usualMeals: ReadonlyMap<number, MealArtKind>): DishGroup[] => {
    const groups: DishGroup[] = [];
    for (const key of DISH_GROUP_ORDER) {
        const inGroup = dishes.filter(dish => (usualMeals.get(dish.id) ?? 'unplanned') === key);
        if (inGroup.length > 0) groups.push({ key, dishes: inGroup });
    }
    return groups;
};
