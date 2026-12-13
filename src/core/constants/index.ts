// Shared numeric constants. Anything that would otherwise appear as a bare
// number in logic belongs here, so the value has a name and a single home.

/** Energy yield per gram of each macronutrient, in kcal. */
export const CALORIES_PER_GRAM = Object.freeze({
    protein: 4,
    carbs: 4,
    fat: 9,
} as const);

/** Days in a week — the width of every calendar and planner grid. */
export const DAYS_PER_WEEK = 7;

/** Lowest daily calorie target the app will ever recommend. */
export const MINIMUM_TARGET_CALORIES = 1200;

/** Default macro split applied to a calorie target, as fractions summing to 1. */
export const DEFAULT_MACRO_SPLIT = Object.freeze({
    protein: 0.30,
    carbs: 0.45,
    fat: 0.25,
} as const);

/** Portions eaten by a planned meal entry when the user has not said otherwise. */
export const DEFAULT_SERVINGS_EATEN = 1;

/**
 * Order meals are eaten in. Slots outside this list (the numbered snacks) sort
 * after it, so "the next meal" follows the day rather than insertion order.
 */
export const MEAL_SLOT_ORDER = Object.freeze(['breakfast', 'lunch', 'dinner'] as const);

/** The three main meals of a day; numbered snack slots come on top of these. */
export type MainMealSlot = (typeof MEAL_SLOT_ORDER)[number];

/** A nutrient that carries energy: the keys of {@link CALORIES_PER_GRAM}. */
export type Macronutrient = keyof typeof CALORIES_PER_GRAM;

/** Height, in points, of the fade under the status bar where scrolled content disappears. */
export const TOP_FADE_HEIGHT = 24;

/** How many years back the birthday picker's year column reaches. */
export const BIRTHDAY_YEARS_SPAN = 100;

/** Age the birthday picker opens on while no birthday is set, so it starts near likely years. */
export const BIRTHDAY_PICKER_START_AGE = 30;

/** Sideways finger travel, in points, before a swipe between tabs takes over from a tap or a scroll. */
export const TAB_SWIPE_ACTIVATION_DISTANCE = 25;

/** Vertical finger travel, in points, after which the gesture is a scroll and never a tab swipe. */
export const TAB_SWIPE_VERTICAL_TOLERANCE = 20;

/** Sideways travel, in points, that switches the tab when the finger is lifted. */
export const TAB_SWIPE_MIN_DISTANCE = 70;

/** Sideways speed, in points per second, that switches the tab even after a short flick. */
export const TAB_SWIPE_MIN_VELOCITY = 600;
