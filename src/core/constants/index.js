// Shared numeric constants. Anything that would otherwise appear as a bare
// number in logic belongs here, so the value has a name and a single home.

/** Energy yield per gram of each macronutrient, in kcal. */
export const CALORIES_PER_GRAM = Object.freeze({
    protein: 4,
    carbs: 4,
    fat: 9,
});

/** Days in a week — the width of every calendar and planner grid. */
export const DAYS_PER_WEEK = 7;

/** Lowest daily calorie target the app will ever recommend. */
export const MINIMUM_TARGET_CALORIES = 1200;

/** Default macro split applied to a calorie target, as fractions summing to 1. */
export const DEFAULT_MACRO_SPLIT = Object.freeze({
    protein: 0.30,
    carbs: 0.45,
    fat: 0.25,
});

/** Portions eaten by a planned meal entry when the user has not said otherwise. */
export const DEFAULT_SERVINGS_EATEN = 1;
