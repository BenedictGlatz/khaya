/**
 * The MCP tools for single planned meals (ADR 0019): fine-tune the ingredient
 * amounts of one planned dish, plan a one-off meal that has no dish (from a
 * photo or a description), and turn such a one-off meal into a saved dish.
 * Like the other write tools they change the `@fit_fuel_meal_plans` records,
 * so the devices pull the change like an edit made on another device.
 */
import { normalizeServings, plannedMealNutrition } from '@core/calculations';
import type { MealTuning, Nutrition, OneOffMeal } from '@core/calculations';
import type { Dish, Ingredient } from '@core/storage/types';
import { isOneOff, loadDishes, loadIngredients, slotEntries, tuningOf } from './readTools';
import { ToolInputError, dateArgument, numberArgument, objectListArgument, slotArgument, textArgument } from './toolInput';
import type { ToolArguments } from './toolInput';
import { DATE, INGREDIENT_LINES, SLOT } from './toolSchemas';
import type { Tool } from './toolSchemas';
import { DATA_KEYS, readParts, writeParts } from './userRecords';
import type { ToolContext } from './userRecords';
import { MAX_DISH_INGREDIENTS, MAX_DISH_NAME_LENGTH, MAX_GRAMS, MAX_SERVINGS, createDish, dishLinesArgument, newEntryId } from './writeTools';

/** The most kcal one portion of a one-off meal may have. */
export const MAX_ONE_OFF_CALORIES = 10000;
/** The most grams of one macro in one portion of a one-off meal. */
export const MAX_ONE_OFF_MACRO_GRAMS = 1000;
// Entry ids are made by the app and are short; anything longer is no entry id.
const MAX_ENTRY_ID_LENGTH = 64;
// Grams closer than this to the dish's own amount count as the dish's amount,
// as in the app's tuning list.
const SAME_GRAMS_TOLERANCE = 0.5;

const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

// One decimal is plenty for Claude, and keeps the answers short.
const round = (value: number): number => Math.round(value * 10) / 10;

const roundedMacros = (nutrition: Nutrition): Omit<Nutrition, 'price'> => ({
    calories: round(nutrition.calories),
    protein: round(nutrition.protein),
    carbs: round(nutrition.carbs),
    fat: round(nutrition.fat),
});

/** A stored day of the meal plan, and where one of its entries sits. */
interface FoundEntry {
    day: Record<string, unknown>;
    slot: string;
    entries: Record<string, unknown>[];
    index: number;
    entry: Record<string, unknown>;
}

/**
 * Reads a day of the meal plan and finds the entry with the given id in it.
 * @param context - Who is asking
 * @param date - The day
 * @param entryId - The entry's id, as get_week_plan reports it
 * @returns The day, the entry's slot and the entry
 */
const findEntry = async (context: ToolContext, date: string, entryId: string): Promise<FoundEntry> => {
    const plans = await readParts(context, DATA_KEYS.mealPlans, { from: date, to: date });
    const stored = plans.get(date);
    const day: Record<string, unknown> = isObject(stored) ? { ...stored } : {};
    for (const [slot, slotValue] of Object.entries(day)) {
        const entries = slotEntries(slotValue);
        const index = entries.findIndex(entry => String(entry.entryId) === entryId);
        const entry = entries[index];
        if (entry) return { day, slot, entries, index, entry };
    }
    throw new ToolInputError(`No meal on ${date} has the entryId "${entryId}". get_week_plan shows the planned meals and their entryIds.`);
};

/**
 * Writes a day back with one entry replaced.
 * @param context - Who is asking
 * @param date - The day
 * @param found - The day and the entry's place, from findEntry
 * @param entry - The entry's new value
 */
const writeEntry = async (context: ToolContext, date: string, found: FoundEntry, entry: Record<string, unknown>): Promise<void> => {
    const entries = [...found.entries];
    entries[found.index] = entry;
    const day = { ...found.day, [found.slot]: entries };
    await writeParts(context, DATA_KEYS.mealPlans, new Map([[date, day]]));
};

/**
 * Every ingredient id the given ones name must exist.
 * @param ids - The ids to check
 * @param ingredients - The stored ingredients
 */
const requireIngredients = (ids: number[], ingredients: Ingredient[]): void => {
    const known = new Set(ingredients.map(ingredient => ingredient.id));
    const unknown = ids.filter(id => !known.has(id));
    if (unknown.length > 0) {
        throw new ToolInputError(`No ingredient has the id ${unknown.join(', ')}. list_ingredients shows the ingredients there are.`);
    }
};

/**
 * The grams of each ingredient in one portion of a dish, as the recipe has them.
 * @param dish - The dish
 * @returns Ingredient id → grams per portion
 */
const dishPortionGrams = (dish: Dish): Map<number, number> => {
    const portions = normalizeServings(dish.servings);
    const grams = new Map<number, number>();
    for (const line of Array.isArray(dish.ingredients) ? dish.ingredients : []) {
        grams.set(line.ingredientId, (grams.get(line.ingredientId) ?? 0) + line.grams / portions);
    }
    return grams;
};

/**
 * tune_meal: changes the grams of some ingredients in ONE planned meal of a
 * dish, per portion, without touching the dish. Ingredients not named keep
 * what they had; an amount equal to the dish's own makes the line follow the
 * dish again; 0 leaves an ingredient out; an ingredient the dish lacks is added.
 * @param context - Who is asking
 * @param args - `date`, `entryId`, `ingredients` ([{ ingredientId, gramsPerPortion }]),
 * optionally `reset` (start again from the dish) and `servings`
 * @returns The meal as it is now, with its nutrition
 */
export const tuneMeal = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const date = dateArgument(args, 'date');
    const entryId = textArgument(args, 'entryId', MAX_ENTRY_ID_LENGTH);
    const reset = args.reset === true;
    const changes = args.ingredients === undefined && reset ? [] : objectListArgument(args, 'ingredients', MAX_DISH_INGREDIENTS).map(item => ({
        ingredientId: numberArgument(item, 'ingredientId', { min: 1, max: Number.MAX_SAFE_INTEGER }),
        grams: numberArgument(item, 'gramsPerPortion', { min: 0, max: MAX_GRAMS }),
    }));
    const servings = args.servings === undefined ? null
        : normalizeServings(numberArgument(args, 'servings', { min: 0.1, max: MAX_SERVINGS }));

    const [found, dishes, ingredients] = await Promise.all([
        findEntry(context, date, entryId), loadDishes(context), loadIngredients(context),
    ]);
    if (isOneOff(found.entry.oneOff)) {
        throw new ToolInputError('That meal is a one-off meal without ingredients. make_dish_from_one_off turns it into a dish first.');
    }
    const dish = dishes.find(candidate => candidate.id === found.entry.dishId);
    if (!dish) throw new ToolInputError('The dish of that meal no longer exists, so it cannot be tuned.');
    requireIngredients(changes.map(change => change.ingredientId), ingredients);

    // Start from the meal's tuning (or none on reset), then apply each change.
    const dishGrams = dishPortionGrams(dish);
    const tuning: MealTuning = reset ? {} : { ...(tuningOf(found.entry.tuning) ?? {}) };
    for (const change of changes) {
        const key = String(change.ingredientId);
        const own = dishGrams.get(change.ingredientId) ?? 0;
        if (Math.abs(change.grams - own) < SAME_GRAMS_TOLERANCE) delete tuning[key];
        else tuning[key] = change.grams;
    }

    const servingsEaten = servings ?? (typeof found.entry.servingsEaten === 'number' ? found.entry.servingsEaten : 1);
    const tuned = Object.keys(tuning).length > 0;
    // An untuned meal stores no tuning at all, like one the app saved.
    const entry: Record<string, unknown> = { ...found.entry, servingsEaten, tuning };
    if (!tuned) delete entry.tuning;
    await writeEntry(context, date, found, entry);

    const ingredientNames = new Map(ingredients.map(ingredient => [ingredient.id, ingredient.name]));
    const nutrition = plannedMealNutrition({ servingsEaten, tuning: tuned ? tuning : undefined }, dish, ingredients);
    return {
        date,
        slot: found.slot,
        entryId,
        dish: dish.name,
        servingsEaten,
        tuning: Object.entries(tuning).map(([id, grams]) => ({
            ingredientId: Number(id),
            ingredient: ingredientNames.get(Number(id)) ?? null,
            gramsPerPortion: grams,
        })),
        ...roundedMacros(nutrition),
    };
};

/**
 * The nutrition of one portion of a one-off meal, from the tool's arguments.
 * @param args - The tool's arguments
 * @returns The one-off meal
 */
const oneOffArgument = (args: ToolArguments): OneOffMeal => ({
    name: textArgument(args, 'name', MAX_DISH_NAME_LENGTH),
    calories: numberArgument(args, 'calories', { min: 0, max: MAX_ONE_OFF_CALORIES }),
    protein: numberArgument(args, 'protein', { min: 0, max: MAX_ONE_OFF_MACRO_GRAMS }),
    carbs: numberArgument(args, 'carbs', { min: 0, max: MAX_ONE_OFF_MACRO_GRAMS }),
    fat: numberArgument(args, 'fat', { min: 0, max: MAX_ONE_OFF_MACRO_GRAMS }),
});

/**
 * add_one_off_meal: plans a meal that is no saved dish, with its nutrition
 * per portion, for instance estimated from a photo or a description.
 * @param context - Who is asking
 * @param args - `date`, `slot`, `name`, per portion `calories`, `protein`, `carbs`, `fat`,
 * optionally `servings` and `replace` (instead of the slot's meals)
 * @returns The new entry
 */
export const addOneOffMeal = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const date = dateArgument(args, 'date');
    const slot = slotArgument(args, 'slot');
    const oneOff = oneOffArgument(args);
    const servingsEaten = normalizeServings(numberArgument(args, 'servings', { min: 0.1, max: MAX_SERVINGS, fallback: 1 }));
    const replace = args.replace === true;

    const plans = await readParts(context, DATA_KEYS.mealPlans, { from: date, to: date });
    const stored = plans.get(date);
    const day: Record<string, unknown> = isObject(stored) ? { ...stored } : {};
    const before = slotEntries(day[slot]);

    const entry = { entryId: newEntryId(context.now()), oneOff, servingsEaten, consumedAt: null };
    day[slot] = replace ? [entry] : [...before, entry];
    await writeParts(context, DATA_KEYS.mealPlans, new Map([[date, day]]));

    const nutrition = plannedMealNutrition({ servingsEaten, oneOff }, undefined, []);
    return { date, slot, entryId: entry.entryId, name: oneOff.name, servingsEaten, replaced: replace ? before.length : 0, ...roundedMacros(nutrition) };
};

/**
 * make_dish_from_one_off: saves a planned one-off meal as a dish of stored
 * ingredients, and plans the new dish in its place (same portions, still
 * checked off if it was).
 * @param context - Who is asking
 * @param args - `date`, `entryId`, `ingredients` (the whole recipe), optionally
 * `name` (default: the one-off meal's) and `servings` (portions the recipe yields)
 * @returns The new dish, and one portion of it beside the one-off meal's values
 */
export const makeDishFromOneOff = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const date = dateArgument(args, 'date');
    const entryId = textArgument(args, 'entryId', MAX_ENTRY_ID_LENGTH);
    const lines = dishLinesArgument(args, 'ingredients');
    const servings = numberArgument(args, 'servings', { min: 1, max: MAX_SERVINGS, fallback: 1 });

    const found = await findEntry(context, date, entryId);
    const oneOff = found.entry.oneOff;
    if (!isOneOff(oneOff)) throw new ToolInputError('That meal is a dish already, not a one-off meal.');
    const name = args.name === undefined ? oneOff.name : textArgument(args, 'name', MAX_DISH_NAME_LENGTH);

    const dish = await createDish(context, name, servings, lines);
    // The same entry, now of the dish: it keeps its id, portions and check-off.
    const entry: Record<string, unknown> = { ...found.entry, dishId: dish.id };
    delete entry.oneOff;
    delete entry.tuning;
    await writeEntry(context, date, found, entry);

    const ingredients = await loadIngredients(context);
    return {
        dishId: dish.id,
        name,
        servings,
        perPortion: roundedMacros(plannedMealNutrition({ servingsEaten: 1 }, dish, ingredients)),
        oneOffPerPortion: roundedMacros({ ...oneOff, price: 0 }),
        date,
        slot: found.slot,
        entryId,
    };
};

const ENTRY_ID = { type: 'string', minLength: 1, maxLength: MAX_ENTRY_ID_LENGTH, description: 'A meal\'s entryId from get_week_plan.' };
const PER_PORTION = (what: string, max: number) => ({ type: 'number', minimum: 0, maximum: max, description: `${what} in one portion.` });

/** The tools of this module, as `tools/list` describes them. */
export const MEAL_TOOLS: readonly Tool[] = [
    {
        name: 'tune_meal',
        title: 'Fine-tune one planned meal',
        description: 'Changes the ingredient amounts of ONE planned meal of a dish, per portion, without changing the '
            + 'dish ("Bolognese today, but with less pasta"). Name only the ingredients to change: gramsPerPortion 0 '
            + 'leaves one out, an ingredient the dish lacks is added, and the dish\'s own amount makes it follow the dish '
            + 'again. reset: true starts again from the dish. To fit a week to the daily target (get_targets), tune its '
            + 'meals one by one, for instance after apply_preset. The shopping list counts the tuned amounts.',
        inputSchema: {
            type: 'object',
            properties: {
                date: DATE,
                entryId: ENTRY_ID,
                ingredients: {
                    type: 'array',
                    maxItems: MAX_DISH_INGREDIENTS,
                    items: {
                        type: 'object',
                        properties: {
                            ingredientId: { type: 'integer', description: 'An ingredient id from list_ingredients.' },
                            gramsPerPortion: { type: 'number', minimum: 0, description: 'Grams in one portion; 0 leaves it out.' },
                        },
                        required: ['ingredientId', 'gramsPerPortion'],
                        additionalProperties: false,
                    },
                },
                reset: { type: 'boolean', default: false, description: 'Drop the meal\'s earlier changes first.' },
                servings: { type: 'number', minimum: 0.1, description: 'Also set the portions eaten (steps of 0.1).' },
            },
            required: ['date', 'entryId'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true },
        run: tuneMeal,
    },
    {
        name: 'add_one_off_meal',
        title: 'Plan a one-off meal',
        description: 'Plans a meal that is no saved dish, with its calories and macros per portion, for instance '
            + 'estimated from a photo or a description ("put this in instead of my dinner": replace: true). '
            + 'It counts towards the day but adds nothing to the shopping list. make_dish_from_one_off can save it as a dish later.',
        inputSchema: {
            type: 'object',
            properties: {
                date: DATE,
                slot: SLOT,
                name: { type: 'string', minLength: 1, maxLength: MAX_DISH_NAME_LENGTH },
                calories: PER_PORTION('kcal', MAX_ONE_OFF_CALORIES),
                protein: PER_PORTION('Grams of protein', MAX_ONE_OFF_MACRO_GRAMS),
                carbs: PER_PORTION('Grams of carbs', MAX_ONE_OFF_MACRO_GRAMS),
                fat: PER_PORTION('Grams of fat', MAX_ONE_OFF_MACRO_GRAMS),
                servings: { type: 'number', minimum: 0.1, default: 1, description: 'Portions eaten (steps of 0.1).' },
                replace: { type: 'boolean', default: false, description: 'Remove the meals the slot held so far.' },
            },
            required: ['date', 'slot', 'name', 'calories', 'protein', 'carbs', 'fat'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false },
        run: addOneOffMeal,
    },
    {
        name: 'make_dish_from_one_off',
        title: 'Save a one-off meal as a dish',
        description: 'Turns a planned one-off meal into a saved dish of the user\'s ingredients ("make a dish of it") '
            + 'and plans the dish in its place. Add missing ingredients with add_ingredient first. Returns one portion '
            + 'of the new dish beside the one-off meal\'s values, so the recipe can be checked against them.',
        inputSchema: {
            type: 'object',
            properties: {
                date: DATE,
                entryId: ENTRY_ID,
                name: { type: 'string', minLength: 1, maxLength: MAX_DISH_NAME_LENGTH, description: 'Default: the one-off meal\'s name.' },
                servings: { type: 'number', minimum: 1, default: 1, description: 'Portions the whole recipe yields.' },
                ingredients: INGREDIENT_LINES,
            },
            required: ['date', 'entryId', 'ingredients'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false },
        run: makeDishFromOneOff,
    },
];
