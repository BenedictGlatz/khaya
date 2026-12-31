/**
 * The ingredient form, free of React: the fields as typed, their validation
 * into what storage saves, the derived price per kilo, and the numbering of
 * store sections.
 */
import { MICRONUTRIENT_KEYS } from '@core/constants/micronutrients';
import type { MicronutrientKey } from '@core/constants/micronutrients';
import { SUGAR_FIBRE_KEYS } from '@core/constants/sugarFibre';
import type { SugarFibreKey } from '@core/constants/sugarFibre';
import type { MicronutrientOrigin, MicronutrientValue } from '@core/calculations';
import type { Ingredient, IngredientInput } from '@core/storage/types';

const GRAMS_PER_KG = 1000;

/** The field of a vitamin, a mineral, sugar or fibre: its text, and whether Claude estimated it or the user typed it. */
export interface MicronutrientField {
    text: string;
    origin: MicronutrientOrigin;
}

/** The fields of the vitamins and minerals; an empty one is missing, since its value is unknown. */
export type MicronutrientFields = Partial<Record<MicronutrientKey, MicronutrientField>>;

/** The fields of sugar and fibre, in the same way (#567). */
export type SugarFibreFields = Partial<Record<SugarFibreKey, MicronutrientField>>;

/** The form fields, exactly as typed. `storeSection` is '' for none. */
export interface IngredientFormValues {
    name: string;
    gramsPerPackage: string;
    gramsInStock: string;
    caloriesPer100g: string;
    proteinPer100g: string;
    carbsPer100g: string;
    fatPer100g: string;
    pricePerPackage: string;
    storeSection: string;
    micronutrients: MicronutrientFields;
    sugarFibre: SugarFibreFields;
}

/** The fields that hold a plain text. */
export type IngredientTextField = Exclude<keyof IngredientFormValues, 'micronutrients' | 'sugarFibre'>;

/** The form of a new ingredient. */
export const EMPTY_INGREDIENT_FORM: IngredientFormValues = {
    name: '',
    gramsPerPackage: '',
    gramsInStock: '0',
    caloriesPer100g: '',
    proteinPer100g: '',
    carbsPer100g: '',
    fatPer100g: '',
    pricePerPackage: '',
    storeSection: '',
    micronutrients: {},
    sugarFibre: {},
};

const toNutrientFields = <Key extends string>(
    values: Partial<Record<Key, MicronutrientValue>>,
    keys: readonly Key[],
): Partial<Record<Key, MicronutrientField>> => {
    const fields: Partial<Record<Key, MicronutrientField>> = {};
    for (const key of keys) {
        const value = values[key];
        if (value) fields[key] = { text: String(value.amount), origin: value.origin };
    }
    return fields;
};

/**
 * The vitamin and mineral fields, or those of sugar and fibre, after the user typed into one: what they type is
 * no estimate any more, and an emptied field is unknown again.
 * @param fields - The fields so far
 * @param key - The nutrient typed into
 * @param text - The field's new text
 * @returns The fields afterwards
 */
export const typeNutrient = <Key extends string>(
    fields: Partial<Record<Key, MicronutrientField>>,
    key: Key,
    text: string,
): Partial<Record<Key, MicronutrientField>> => {
    const next = { ...fields };
    if (text.trim() === '') delete next[key];
    else next[key] = { text, origin: 'typed' };
    return next;
};

/**
 * The form filled from a stored ingredient.
 * @param ingredient - The ingredient to edit
 * @returns The field values
 */
export const toFormValues = (ingredient: Ingredient): IngredientFormValues => ({
    name: ingredient.name,
    gramsPerPackage: String(ingredient.gramsPerPackage),
    gramsInStock: String(ingredient.gramsInStock ?? 0),
    caloriesPer100g: String(ingredient.caloriesPer100g),
    proteinPer100g: String(ingredient.proteinPer100g),
    carbsPer100g: String(ingredient.carbsPer100g),
    fatPer100g: String(ingredient.fatPer100g),
    pricePerPackage: String(ingredient.pricePerPackage),
    storeSection: ingredient.storeSection ?? '',
    micronutrients: toNutrientFields(ingredient.micronutrients ?? {}, MICRONUTRIENT_KEYS),
    sugarFibre: toNutrientFields(ingredient.sugarFibre ?? {}, SUGAR_FIBRE_KEYS),
});

/** The first field that blocks saving, in the order the form shows them. */
export type IngredientFormProblem =
    | 'missingName'
    | 'invalidGrams'
    | 'invalidCalories'
    | 'invalidProtein'
    | 'invalidCarbs'
    | 'invalidFat'
    | 'invalidSugarFibre'
    | 'invalidPrice'
    | 'invalidMicronutrient';

// A number as typed, with a comma or a point as decimal mark; NaN when it is none.
const parseDecimal = (text: string): number => parseFloat(text.replace(',', '.'));

// A required number: filled in, and above 0 (`mustBePositive`) or at least 0.
const isValidNumber = (text: string, mustBePositive: boolean): boolean => {
    if (!text) return false;
    const value = parseDecimal(text);
    if (Number.isNaN(value)) return false;
    return mustBePositive ? value > 0 : value >= 0;
};

// The values of some nutrients to store, or null when a field holds no number of at least 0.
const parseNutrientFields = <Key extends string>(
    fields: Partial<Record<Key, MicronutrientField>>,
    keys: readonly Key[],
): Partial<Record<Key, MicronutrientValue>> | null => {
    const values: Partial<Record<Key, MicronutrientValue>> = {};
    for (const key of keys) {
        const field = fields[key];
        if (!field) continue;
        if (!isValidNumber(field.text, false)) return null;
        values[key] = { amount: parseDecimal(field.text), origin: field.origin };
    }
    return values;
};

/**
 * Validates the form and builds the ingredient to save. Package size and price
 * must be above 0; nutrition values must be filled in and not negative; the
 * stock may be left empty (0), and so may sugar, fibre and each vitamin and mineral (unknown).
 * @param values - The fields as typed
 * @returns The ingredient to save, or the first problem found
 */
export const validateIngredientForm = (
    values: IngredientFormValues,
): { ingredient: IngredientInput } | { problem: IngredientFormProblem } => {
    const name = values.name.trim();
    if (!name) return { problem: 'missingName' };
    if (!isValidNumber(values.gramsPerPackage, true)) return { problem: 'invalidGrams' };
    if (!isValidNumber(values.caloriesPer100g, false)) return { problem: 'invalidCalories' };
    if (!isValidNumber(values.proteinPer100g, false)) return { problem: 'invalidProtein' };
    if (!isValidNumber(values.carbsPer100g, false)) return { problem: 'invalidCarbs' };
    if (!isValidNumber(values.fatPer100g, false)) return { problem: 'invalidFat' };
    const sugarFibre = parseNutrientFields(values.sugarFibre, SUGAR_FIBRE_KEYS);
    if (!sugarFibre) return { problem: 'invalidSugarFibre' };
    if (!isValidNumber(values.pricePerPackage, true)) return { problem: 'invalidPrice' };
    const micronutrients = parseNutrientFields(values.micronutrients, MICRONUTRIENT_KEYS);
    if (!micronutrients) return { problem: 'invalidMicronutrient' };

    return {
        ingredient: {
            name,
            gramsPerPackage: parseDecimal(values.gramsPerPackage),
            gramsInStock: parseDecimal(values.gramsInStock) || 0,
            caloriesPer100g: parseDecimal(values.caloriesPer100g),
            proteinPer100g: parseDecimal(values.proteinPer100g),
            carbsPer100g: parseDecimal(values.carbsPer100g),
            fatPer100g: parseDecimal(values.fatPer100g),
            pricePerPackage: parseDecimal(values.pricePerPackage),
            storeSection: values.storeSection || null,
            micronutrients,
            sugarFibre,
        },
    };
};

/**
 * The price per kilo for the typed package size and price, with two decimals.
 * @param gramsPerPackageText - Package size as typed
 * @param pricePerPackageText - Package price as typed
 * @returns E.g. `'13.98'`, or `'0.00'` until both fields hold positive numbers
 */
export const pricePerKgText = (gramsPerPackageText: string, pricePerPackageText: string): string => {
    const grams = parseDecimal(gramsPerPackageText);
    const price = parseDecimal(pricePerPackageText);
    if (grams > 0 && price > 0) {
        return (price / (grams / GRAMS_PER_KG)).toFixed(2);
    }
    return '0.00';
};

/**
 * Section keys in numeric order ('2' before '10').
 * @param keys - Section keys
 * @returns A sorted copy
 */
export const sortSectionKeys = (keys: readonly string[]): string[] => [...keys].sort((a, b) => Number(a) - Number(b));

/**
 * The key for a new section: one above the highest, or '1' for the first.
 * @param keys - Existing section keys
 * @returns The new key
 */
export const nextSectionKey = (keys: readonly string[]): string => {
    let highest = 0;
    for (const key of keys) {
        highest = Math.max(highest, Number(key));
    }
    return String(highest + 1);
};

/**
 * Which section the form should select after a section was deleted. Storage
 * renumbers the sections above the deleted one down by one, so a selection
 * above it moves down with it, and a selection of the deleted one is cleared.
 * @param selected - The selected section key, '' for none
 * @param deletedKey - The key of the deleted section
 * @returns The selected key afterwards
 */
export const selectionAfterSectionDelete = (selected: string, deletedKey: string): string => {
    if (selected === deletedKey) return '';
    const selectedNumber = Number(selected);
    if (selected !== '' && !Number.isNaN(selectedNumber) && selectedNumber > Number(deletedKey)) {
        return String(selectedNumber - 1);
    }
    return selected;
};
