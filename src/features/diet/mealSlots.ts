/**
 * The planner's meal slots as it shows them; the rules for their keys and
 * order are in `@core/utils/mealSlotOrder`, shared with the MCP server.
 */
import { SUPPLEMENTS_SLOT } from '@core/constants';
import { MEAL_SLOT_COLORS, SNACK_COLORS } from '@theme/colors';
import type { MealSlot } from '@core/storage/types';
import { isMainMealSlot, snackNumber } from '@core/utils/mealSlotOrder';

/** A slot as the planner shows it. */
export interface PlannerSlot {
    key: MealSlot;
    /** The snack's number, or null for a main meal and the supplements. */
    snackNumber: number | null;
    color: string;
}

/**
 * Describes a slot for display.
 * @param key - Slot key
 * @returns Its snack number, if any, and its checkbox color
 */
export const toPlannerSlot = (key: MealSlot): PlannerSlot => {
    if (isMainMealSlot(key) || key === SUPPLEMENTS_SLOT) {
        return { key, snackNumber: null, color: MEAL_SLOT_COLORS[key] };
    }
    const number = snackNumber(key);
    const color = SNACK_COLORS[Math.max(0, number - 1) % SNACK_COLORS.length] ?? SNACK_COLORS[0] ?? MEAL_SLOT_COLORS.breakfast;
    return { key, snackNumber: number, color };
};
