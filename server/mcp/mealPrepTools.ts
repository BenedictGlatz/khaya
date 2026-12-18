/**
 * Meal prep for Claude (#241, ADR 0023): which planned meals are cooked
 * together and how much to cook on the cooking day, found exactly as the
 * planner finds them (`findMealPreps`), and `set_meal_prep`, which marks a meal
 * as cooked fresh on its own day, or takes it from the prep again.
 */
import { findMealPreps } from '@core/calculations';
import type { MealPrep, PrepMeal } from '@core/calculations';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { isOneOff, loadDishes, loadIngredients, slotEntries, tuningOf } from './readTools';
import { ToolInputError, dateArgument, textArgument } from './toolInput';
import type { ToolArguments } from './toolInput';
import { DATA_KEYS, readParts, writeParts } from './userRecords';
import type { ToolContext } from './userRecords';
import { DATE } from './toolSchemas';
import type { Tool } from './toolSchemas';

// How far around the asked days meals are read: a prep may be cooked days
// before them and last days after them (as in the planner).
const PREP_LOOK_AROUND_DAYS = 14;
// Entry ids are made by the app and are short; anything longer is no entry id.
const MAX_ENTRY_ID_LENGTH = 64;

const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const shiftDate = (date: string, days: number): string => toLocalISODate(addDays(fromLocalISODate(date), days));

/**
 * The stored meals of some days as meal prep needs them.
 * @param plans - Date → stored day (slot → entries)
 * @returns One item per planned meal
 */
const toPrepMeals = (plans: Map<string, unknown>): PrepMeal[] => {
    const meals: PrepMeal[] = [];
    for (const [date, day] of plans) {
        if (!isObject(day)) continue;
        for (const [slot, slotValue] of Object.entries(day)) {
            for (const entry of slotEntries(slotValue)) {
                const oneOff = isOneOff(entry.oneOff) ? entry.oneOff : undefined;
                meals.push({
                    date,
                    slot,
                    entryId: String(entry.entryId),
                    dishId: !oneOff && typeof entry.dishId === 'number' ? entry.dishId : null,
                    servingsEaten: typeof entry.servingsEaten === 'number' ? entry.servingsEaten : 1,
                    tuning: tuningOf(entry.tuning),
                    oneOff,
                    freshlyCooked: entry.freshlyCooked === true,
                });
            }
        }
    }
    return meals;
};

/**
 * The meal preps that cover any day from `from` to `to`, as Claude reads them:
 * the dish, the cooking day, the days it covers, the portions and the grams
 * of each ingredient to cook.
 * @param context - Who is asking
 * @param from - The first day (YYYY-MM-DD)
 * @param to - The last day (YYYY-MM-DD)
 * @returns The preps, by cooking day
 */
export const mealPrepsIn = async (context: ToolContext, from: string, to: string): Promise<unknown[]> => {
    const [plans, dishes, ingredients] = await Promise.all([
        readParts(context, DATA_KEYS.mealPlans, { from: shiftDate(from, -PREP_LOOK_AROUND_DAYS), to: shiftDate(to, PREP_LOOK_AROUND_DAYS) }),
        loadDishes(context),
        loadIngredients(context),
    ]);
    const dishNames = new Map(dishes.map(dish => [dish.id, dish.name]));
    const ingredientNames = new Map(ingredients.map(ingredient => [ingredient.id, ingredient.name]));
    const overlaps = (prep: MealPrep): boolean => prep.dates.some(date => date >= from && date <= to);

    return findMealPreps(toPrepMeals(plans), dishes).filter(overlaps).map(prep => ({
        dishId: prep.dishId,
        dish: dishNames.get(prep.dishId) ?? null,
        slot: prep.slot,
        cookOn: prep.cookDate,
        days: prep.dates,
        entryIds: prep.entryIds,
        portions: Math.round(prep.portions * 10) / 10,
        cook: prep.lines.map(line => ({
            ingredientId: line.ingredientId,
            ingredient: ingredientNames.get(line.ingredientId) ?? null,
            grams: Math.round(line.grams),
        })),
    }));
};

/**
 * set_meal_prep: marks a planned meal as cooked fresh on its own day (so it
 * starts a new cook instead of being eaten from the day before's), or with
 * `freshlyCooked` false takes it from the prep again.
 * @param context - Who is asking
 * @param args - `date`, `entryId` and `freshlyCooked` (default true)
 * @returns The meal, its mark, and the meal preps around its day now
 */
export const setMealPrep = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const date = dateArgument(args, 'date');
    const entryId = textArgument(args, 'entryId', MAX_ENTRY_ID_LENGTH);
    if (args.freshlyCooked !== undefined && typeof args.freshlyCooked !== 'boolean') {
        throw new ToolInputError('"freshlyCooked" must be true or false.');
    }
    const freshlyCooked = args.freshlyCooked !== false;

    const plans = await readParts(context, DATA_KEYS.mealPlans, { from: date, to: date });
    const stored = plans.get(date);
    const day: Record<string, unknown> = isObject(stored) ? { ...stored } : {};
    let found = false;
    for (const [slot, slotValue] of Object.entries(day)) {
        const entries = slotEntries(slotValue);
        if (!entries.some(entry => String(entry.entryId) === entryId)) continue;
        found = true;
        day[slot] = entries.map(entry => {
            if (String(entry.entryId) !== entryId) return entry;
            if (isOneOff(entry.oneOff)) throw new ToolInputError('A one-off meal is not cooked as a meal prep.');
            const { freshlyCooked: _old, ...rest } = entry;
            return freshlyCooked ? { ...rest, freshlyCooked: true } : rest;
        });
    }
    if (!found) throw new ToolInputError(`No meal ${entryId} is planned on ${date}; get_week_plan lists the entryIds.`);

    await writeParts(context, DATA_KEYS.mealPlans, new Map([[date, day]]));
    return { date, entryId, freshlyCooked, mealPreps: await mealPrepsIn(context, shiftDate(date, -1), shiftDate(date, 1)) };
};

/** The meal prep tool, as `tools/list` returns it. */
export const MEAL_PREP_TOOLS: readonly Tool[] = [
    {
        name: 'set_meal_prep',
        title: 'Cook a meal fresh, or from a meal prep',
        description: 'The same dish (of a recipe of more than one portion) in the same slot on following days counts as a meal prep: cooked once on the first '
            + 'day, for all those days (get_week_plan lists them under mealPreps with the portions and grams to cook). '
            + 'When the user cooks a meal fresh on its own day instead, mark it with freshlyCooked true: a new cook starts '
            + 'there. freshlyCooked false takes it from the day before\'s prep again. The shopping list does not change '
            + 'either way: it buys the planned portions.',
        inputSchema: {
            type: 'object',
            properties: {
                date: { ...DATE, description: 'The meal\'s day, YYYY-MM-DD.' },
                entryId: { type: 'string', minLength: 1, maxLength: MAX_ENTRY_ID_LENGTH, description: 'The meal\'s entryId from get_week_plan.' },
                freshlyCooked: { type: 'boolean', default: true, description: 'false: eaten from the day before\'s prep again.' },
            },
            required: ['date', 'entryId'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
        run: setMealPrep,
    },
];
