/**
 * What the Today card and the planner say about calories (#243): how many are left,
 * that the day is on target, or how many are too many, and how the bar is
 * filled. Free of React.
 */

/** Where the day stands against its calorie target. */
export type CalorieStatus =
    | { kind: 'left'; kcal: number }
    | { kind: 'onTarget' }
    | { kind: 'over'; kcal: number };

/** How the calorie bar is filled: the part up to the target, and the part beyond it. */
export interface CalorieBar {
    /** Share of the bar in the accent colour, 0 to 1. */
    filled: number;
    /** Share of the bar in the warning colour, 0 to 1; 0 unless over the target. */
    over: number;
}

// A part over the target is always at least this wide, so a small excess still shows.
const MIN_OVER_SHARE = 0.07;

/**
 * Where the day stands: within the tolerance of the target (either way) it is
 * on target, below that the calories left, above it the calories too many.
 * @param eaten - Calories eaten (or planned, when Start counts the plan)
 * @param target - The day's calorie target
 * @param tolerance - How many kcal off the target still count as on target, from the settings
 * @returns The status with its rounded amount
 */
export const calorieStatus = (eaten: number, target: number, tolerance: number): CalorieStatus => {
    const difference = Math.round(eaten - target);
    if (target > 0 && Math.abs(difference) <= tolerance) return { kind: 'onTarget' };
    if (difference > 0) return { kind: 'over', kcal: difference };
    return { kind: 'left', kcal: Math.max(0, -difference) };
};

/**
 * How the calorie bar is filled. Up to the target it fills with the eaten
 * share; past the target and its tolerance the bar is full, and the part of the
 * calories beyond the target turns to the warning colour.
 * @param eaten - Calories eaten
 * @param target - The day's calorie target
 * @param tolerance - How many kcal over the target still count as on target
 * @returns The two shares of the bar
 */
export const calorieBar = (eaten: number, target: number, tolerance: number): CalorieBar => {
    if (target <= 0) return { filled: 0, over: 0 };
    if (eaten - target > tolerance) {
        const over = Math.max(MIN_OVER_SHARE, (eaten - target) / eaten);
        return { filled: 1 - over, over };
    }
    return { filled: Math.min(Math.max(eaten / target, 0), 1), over: 0 };
};
