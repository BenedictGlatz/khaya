// Which meal of the day each dish belongs to (#243). The user may file a dish
// under a meal (#341); otherwise it belongs to the meal it is planned for most
// often, wherever else they plan it. Pure, no React.
import type { Dish, WeekMealPlan } from '@core/storage/types';
import { mealArtKindOf } from '@shared/MealArt';
import type { MealArtKind } from '@shared/MealArt';

/** The meals in the order of the day; a tie goes to the earlier one. */
const MEAL_ORDER: readonly MealArtKind[] = ['breakfast', 'lunch', 'dinner', 'snack', 'supplements'];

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
        for (const meal of MEAL_ORDER) {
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
 * The meal a dish mainly belongs to: the one the user filed it under (#341),
 * else the one it is usually planned for.
 * @param dish - The dish
 * @param usualMeals - Each dish's usual meal, from {@link usualMealOfDishes}
 * @returns The meal, or undefined for a dish neither filed nor planned
 */
export const mainMealOf = (dish: Pick<Dish, 'id' | 'mealKind'>, usualMeals: ReadonlyMap<number, MealArtKind>): MealArtKind | undefined =>
    dish.mealKind ?? usualMeals.get(dish.id);
