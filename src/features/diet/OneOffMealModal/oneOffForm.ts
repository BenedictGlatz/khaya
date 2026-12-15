/**
 * The one-off meal form's values, free of React: what was typed, and the meal
 * it makes once it is complete enough to plan.
 */
import { parseAmount } from '@features/diet/mealTuning';
import type { OneOffMeal } from '@core/storage/types';

/** What the form holds, as typed. */
export interface OneOffForm {
    name: string;
    calories: string;
    protein: string;
    carbs: string;
    fat: string;
}

/** An empty form. */
export const EMPTY_ONE_OFF_FORM: OneOffForm = { name: '', calories: '', protein: '', carbs: '', fat: '' };

/**
 * The meal a form describes: it needs a name and the calories; the macros
 * default to 0 when left empty.
 * @param form - The typed values
 * @returns The meal, or null while it is not complete or a number is wrong
 */
export const oneOffFromForm = (form: OneOffForm): OneOffMeal | null => {
    const name = form.name.trim();
    const calories = parseAmount(form.calories);
    // An empty macro means 0; anything typed must be a number.
    const macro = (text: string): number | null => (text.trim() === '' ? 0 : parseAmount(text));
    const protein = macro(form.protein);
    const carbs = macro(form.carbs);
    const fat = macro(form.fat);
    if (name === '' || calories === null || protein === null || carbs === null || fat === null) return null;
    return { name, calories, protein, carbs, fat };
};
