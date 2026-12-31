/**
 * The MCP tools that only read: the dishes and ingredients to plan with, the
 * planned meals of some days. The targets are in targetTools.ts. Each reads the records the
 * devices sync and answers with plain JSON for Claude.
 */
import { currentBodyFat, isTuned, mealEntryNutrition, mealSugarFibre, plannedMealNutrition, readMicronutrients, readSugarFibre, recordToShow, sumSugarFibre } from '@core/calculations';
import type { MealTuning, Nutrition, OneOffMeal, SugarFibreAmounts } from '@core/calculations';
import type { Dish, Ingredient, WeightHistory } from '@core/storage/types';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { daySugarFibreForClaude, sugarFibreForClaude } from './sugarFibre';
import { dateArgument, numberArgument } from './toolInput';
import type { ToolArguments } from './toolInput';
import { slotOrderForDay } from '@core/utils/mealSlotOrder';
import { DATA_KEYS, WHOLE_ENTRY, readDaySlots, readList, readParts } from './userRecords';
import type { ToolContext } from './userRecords';
import { loadDishHabits } from './slotHabits';
import { readDishMealKind } from '@core/utils/dishMealKind';

/** How many days `get_week_plan` returns at most. */
export const MAX_PLAN_DAYS = 31;
const DEFAULT_PLAN_DAYS = 7;

const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

// One decimal is plenty for Claude, and keeps the answers short.
const round = (value: number): number => Math.round(value * 10) / 10;

/**
 * Energy and macros, rounded, without the price.
 * @param nutrition - Amounts as calculated
 * @returns The rounded amounts
 */
const roundedMacros = (nutrition: Nutrition): Omit<Nutrition, 'price'> => ({
    calories: round(nutrition.calories),
    protein: round(nutrition.protein),
    carbs: round(nutrition.carbs),
    fat: round(nutrition.fat),
});

/**
 * Every stored dish that has an id and a name.
 * @param context - Who is asking
 * @returns The dishes
 */
export const loadDishes = async (context: ToolContext): Promise<Dish[]> => {
    const items = await readList(context, DATA_KEYS.dishes);
    return items.filter((item): item is Dish => isObject(item) && typeof item.id === 'number' && typeof item.name === 'string');
};

/**
 * Every stored ingredient that has an id and a name.
 * @param context - Who is asking
 * @returns The ingredients
 */
export const loadIngredients = async (context: ToolContext): Promise<Ingredient[]> => {
    const items = await readList(context, DATA_KEYS.ingredients);
    return items.filter((item): item is Ingredient => isObject(item) && typeof item.id === 'number' && typeof item.name === 'string');
};

/**
 * list_dishes: each dish with what one portion holds and its ingredients.
 * @param context - Who is asking
 * @returns The dishes for Claude
 */
export const listDishes = async (context: ToolContext): Promise<unknown> => {
    const today = toLocalISODate(new Date(context.now()));
    const [dishes, ingredients, habits] = await Promise.all([
        loadDishes(context), loadIngredients(context), loadDishHabits(context, today),
    ]);
    const ingredientNames = new Map(ingredients.map(ingredient => [ingredient.id, ingredient.name]));
    return {
        dishes: dishes.map(dish => ({
            id: dish.id,
            name: dish.name,
            servings: dish.servings,
            // Whether it has a picture (set_dish_image); the SVG itself stays out to keep this short.
            hasImage: typeof dish.image === 'string' && dish.image !== '',
            // A new picture the user has not taken or discarded in the app yet (#290).
            ...(dish.pendingImage ? { newImageWaiting: true } : {}),
            // The meal the user filed it under (#341), or null: then only its usual slots say.
            mealKind: readDishMealKind(dish.mealKind),
            perServing: {
                ...roundedMacros(mealEntryNutrition(dish, 1)),
                ...sugarFibreForClaude(mealSugarFibre({ servingsEaten: 1 }, dish, ingredients)),
            },
            ingredients: (Array.isArray(dish.ingredients) ? dish.ingredients : []).map(line => ({
                ingredientId: line.ingredientId,
                name: ingredientNames.get(line.ingredientId) ?? null,
                grams: line.grams,
            })),
            // How the user plans it: in which meals how often, and when last (#234). Null: not planned lately.
            usualSlots: habits.get(dish.id)?.usualSlots ?? null,
            lastPlanned: habits.get(dish.id)?.lastPlanned ?? null,
        })),
    };
};

/**
 * list_ingredients: each ingredient with what 100 g hold.
 * @param context - Who is asking
 * @param args - `includeMicronutrients` adds the vitamins and minerals (#528); left out by default, as they are long
 * @returns The ingredients for Claude
 */
export const listIngredients = async (context: ToolContext, args: ToolArguments = {}): Promise<unknown> => {
    const ingredients = await loadIngredients(context);
    const withMicronutrients = args.includeMicronutrients === true;
    return {
        ingredients: ingredients.map(ingredient => ({
            id: ingredient.id,
            name: ingredient.name,
            per100g: {
                calories: ingredient.caloriesPer100g,
                protein: ingredient.proteinPer100g,
                carbs: ingredient.carbsPer100g,
                fat: ingredient.fatPer100g,
            },
            // Sugar and fibre (#567) and the nutrients below: one that is missing here is unknown, not 0.
            sugarFibrePer100g: readSugarFibre(ingredient.sugarFibre),
            ...(withMicronutrients ? { micronutrientsPer100g: readMicronutrients(ingredient.micronutrients) } : {}),
        })),
    };
};

/**
 * The entries of a stored slot, whatever format it was saved in: current data
 * is a list of entry objects (a dish, or a one-off meal with no dish, ADR 0019),
 * data from older versions a bare dish id.
 * @param slot - The stored slot value
 * @returns The entries as objects
 */
export const slotEntries = (slot: unknown): Record<string, unknown>[] => {
    const items = Array.isArray(slot) ? slot : [slot];
    const entries: Record<string, unknown>[] = [];
    for (const item of items) {
        if (typeof item === 'number') entries.push({ entryId: String(item), dishId: item });
        else if (isObject(item) && (typeof item.dishId === 'number' || isOneOff(item.oneOff))) entries.push(item);
    }
    return entries;
};

/**
 * Whether a stored value is a one-off meal's values.
 * @param value - The stored `oneOff` field
 * @returns True for a name with numeric nutrition
 */
export const isOneOff = (value: unknown): value is OneOffMeal =>
    isObject(value) && typeof value.name === 'string'
    && ['calories', 'protein', 'carbs', 'fat'].every(key => typeof value[key] === 'number');

/**
 * A stored tuning, if the entry has a usable one: ingredient id → grams per portion.
 * @param value - The stored `tuning` field
 * @returns The tuning, or undefined
 */
export const tuningOf = (value: unknown): MealTuning | undefined => {
    if (!isObject(value)) return undefined;
    const tuning: MealTuning = {};
    for (const [id, grams] of Object.entries(value)) {
        if (typeof grams === 'number' && grams >= 0) tuning[id] = grams;
    }
    return isTuned(tuning) ? tuning : undefined;
};

/**
 * get_week_plan: the planned meals of some days, each with its nutrition and
 * whether it was eaten, and each day's totals.
 * @param context - Who is asking
 * @param args - `start` (YYYY-MM-DD) and `days` (1–31, default 7)
 * @returns The days for Claude
 */
export const getWeekPlan = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const start = dateArgument(args, 'start');
    const dayCount = Math.round(numberArgument(args, 'days', { min: 1, max: MAX_PLAN_DAYS, fallback: DEFAULT_PLAN_DAYS }));
    const dates: string[] = [];
    for (let offset = 0; offset < dayCount; offset++) {
        dates.push(toLocalISODate(addDays(fromLocalISODate(start), offset)));
    }

    const range = { from: dates[0] ?? start, to: dates[dates.length - 1] ?? start };
    const [plans, daySlots, dishes, ingredients] = await Promise.all([
        readParts(context, DATA_KEYS.mealPlans, range),
        readDaySlots(context, range),
        loadDishes(context),
        loadIngredients(context),
    ]);
    const dishesById = new Map(dishes.map(dish => [dish.id, dish]));
    const ingredientNames = new Map(ingredients.map(ingredient => [ingredient.id, ingredient.name]));

    const days = dates.map(date => {
        const stored = plans.get(date);
        const meals: Record<string, unknown[]> = {};
        const total: Nutrition = { calories: 0, protein: 0, carbs: 0, fat: 0, price: 0 };
        const sugarFibre: SugarFibreAmounts[] = [];
        // The day's meals by slot; then listed in the order the planner shows them, empty snacks too (#355).
        const planned = new Map<string, Record<string, unknown>[]>();
        for (const [slot, slotValue] of Object.entries(isObject(stored) ? stored : {})) {
            const entries = slotEntries(slotValue);
            if (entries.length > 0) planned.set(slot, entries);
        }
        const slots = slotOrderForDay(daySlots.get(date) ?? [], Object.fromEntries(planned));
        const unknownSlots = [...planned.keys()].filter(slot => !slots.includes(slot));
        for (const slot of [...slots, ...unknownSlots]) {
            const entries = planned.get(slot);
            if (!entries) continue;
            meals[slot] = entries.map(entry => {
                const oneOff = isOneOff(entry.oneOff) ? entry.oneOff : undefined;
                const dish = oneOff ? undefined : dishesById.get(entry.dishId as number);
                const tuning = oneOff ? undefined : tuningOf(entry.tuning);
                const servingsEaten = typeof entry.servingsEaten === 'number' ? entry.servingsEaten : 1;
                // An eaten meal is reported as it was then, whatever its dish is now (ADR 0055).
                const record = oneOff ? undefined
                    : recordToShow(entry.eaten, typeof entry.consumedAt === 'string', dish !== undefined);
                const nutrition = plannedMealNutrition({ servingsEaten, tuning, oneOff, eaten: record }, dish, ingredients);
                total.calories += nutrition.calories;
                total.protein += nutrition.protein;
                total.carbs += nutrition.carbs;
                total.fat += nutrition.fat;
                const mealAmounts = mealSugarFibre({ servingsEaten, tuning, oneOff, eaten: record }, dish, ingredients);
                sugarFibre.push(mealAmounts);
                if (oneOff) {
                    return {
                        entryId: entry.entryId,
                        oneOff: oneOff.name,
                        servingsEaten,
                        eaten: typeof entry.consumedAt === 'string',
                        ...roundedMacros(nutrition),
                        ...sugarFibreForClaude(mealAmounts),
                    };
                }
                return {
                    entryId: entry.entryId,
                    dishId: entry.dishId,
                    dish: record?.name ?? dish?.name ?? null,
                    servingsEaten,
                    // Grams in one portion that differ from the dish (0: left out).
                    ...(tuning ? {
                        tuning: Object.entries(tuning).map(([id, grams]) => ({
                            ingredientId: Number(id),
                            ingredient: ingredientNames.get(Number(id)) ?? null,
                            gramsPerPortion: grams,
                        })),
                    } : {}),
                    eaten: typeof entry.consumedAt === 'string',
                    // Cooked on its own day, not from the day before's meal prep (ADR 0023).
                    ...(entry.freshlyCooked === true ? { freshlyCooked: true } : {}),
                    ...roundedMacros(nutrition),
                    ...sugarFibreForClaude(mealAmounts),
                };
            });
        }
        return { date, slots, meals, total: { ...roundedMacros(total), ...daySugarFibreForClaude(sumSugarFibre([sugarFibre])) } };
    });
    return { days };
};

/** The body as the targets need it: the latest weight, and the body fat if one is recent (#319). */
export interface CurrentBody {
    /** Weight in kg, or null when there is no weigh-in. */
    weight: number | null;
    /** Body fat in %, or null when there is no recent one. */
    bodyFat: number | null;
}

/**
 * The latest weigh-in, as the app picks it: the entry with the latest date,
 * and the body fat of the latest weigh-in that has a recent one.
 * @param context - Who is asking
 * @returns The weight in kg and the body fat in %, each null when unknown
 */
export const currentBody = async (context: ToolContext): Promise<CurrentBody> => {
    const parts = await readParts(context, DATA_KEYS.weightHistory);
    const latestDate = [...parts.keys()].filter(date => date !== WHOLE_ENTRY).sort().pop();
    const latest = latestDate ? parts.get(latestDate) : undefined;
    const weight = isObject(latest) ? Number(latest.weight) : NaN;

    // Only the body fat of each day is needed to find the current one.
    const history: WeightHistory = {};
    for (const [date, value] of parts) {
        if (date === WHOLE_ENTRY || !isObject(value) || !isObject(value.bodyFat)) continue;
        const percent = Number(value.bodyFat.percent);
        history[date] = { weight: Number(value.weight), timestamp: '', bodyFat: { percent, source: 'manual' } };
    }
    return {
        weight: Number.isFinite(weight) && weight > 0 ? weight : null,
        bodyFat: currentBodyFat(history, toLocalISODate(new Date(context.now()))),
    };
};
