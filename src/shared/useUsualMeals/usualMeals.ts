// Which meal of the day each dish belongs to (#243). A dish has no meal of
// its own (the user plans it wherever they like), so it belongs to the meal it
// is planned for most often. Pure, no React.
import type { WeekMealPlan } from '@core/storage/types';
import { mealArtKindOf } from '@shared/MealArt';
import type { MealArtKind } from '@shared/MealArt';

/** The meals in the order of the day; a tie goes to the earlier one. */
const MEAL_ORDER: readonly MealArtKind[] = ['breakfast', 'lunch', 'dinner', 'snack'];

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

