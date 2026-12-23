import type { DishMealKind } from '@core/storage/types';

/** The meals a dish can be filed under, in the order of the day. */
export const DISH_MEAL_KINDS: readonly DishMealKind[] = ['breakfast', 'lunch', 'dinner', 'snack', 'supplements'];

/**
 * A stored meal kind, or null for anything else: dishes stored before it
 * existed have none, and a broken value counts as none.
 * @param value - Whatever is stored
 * @returns The meal kind, or null
 */
export const readDishMealKind = (value: unknown): DishMealKind | null =>
    (DISH_MEAL_KINDS as readonly unknown[]).includes(value) ? (value as DishMealKind) : null;
