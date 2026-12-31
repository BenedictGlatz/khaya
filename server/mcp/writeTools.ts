/**
 * The MCP tools that change the user's data: a slot's meals, new dishes and new ingredients.
 * They write records in the formats the web backend stores
 * (`@fit_fuel_meal_plans`: date → slot → entries; `@fit_fuel_dishes`: one
 * dish per id), so the devices pull them like an edit made on another device.
 */
import { normalizeServings } from '@core/calculations';
import type { Dish, DishIngredient, Ingredient } from '@core/storage/types';
import { loadDishes, loadIngredients, slotEntries } from './readTools';
import { sugarFibreArgument } from './sugarFibre';
import {
    ToolInputError, dateArgument, numberArgument, objectListArgument, optionalSlotArgument, slotArgument, textArgument,
} from './toolInput';
import type { ToolArguments } from './toolInput';
import { DATA_KEYS, readParts, writeParts } from './userRecords';
import type { ToolContext } from './userRecords';

/** Dishes one slot may hold through `set_meal`. */
export const MAX_DISHES_PER_SLOT = 10;
/** Ingredient lines of a dish made through `add_dish`. */
export const MAX_DISH_INGREDIENTS = 50;
/** The longest dish name. */
export const MAX_DISH_NAME_LENGTH = 100;
/** The most portions a recipe yields, or a meal holds. */
export const MAX_SERVINGS = 100;
/** The most grams of one ingredient in a recipe. */
export const MAX_GRAMS = 10000;
// The random part of a new entry id, as the web backend makes it.
const ENTRY_ID_RANDOM_BASE = 36;
const ENTRY_ID_RANDOM_LENGTH = 9;
/** Nutrition values are per this many grams. */
export const GRAMS_PER_100 = 100;
/** Grams in a kilogram, for the price per kg. */
export const GRAMS_PER_KG = 1000;

const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * A new meal plan entry id: the time, then a random tail, like the app's.
 * @param now - The current time in milliseconds
 * @returns The id
 */
export const newEntryId = (now: number): string =>
    `${now}_${Math.random().toString(ENTRY_ID_RANDOM_BASE).slice(2, 2 + ENTRY_ID_RANDOM_LENGTH)}`;

/**
 * set_meal: a slot of a day holds exactly the given dishes afterwards. A dish
 * that was already there keeps its entry, and so whether it was eaten and its
 * tuning. One-off meals in the slot stay.
 * @param context - Who is asking
 * @param args - `date`, `slot` and `dishes` ([{ dishId, servings? }]; empty removes the slot's dishes)
 * @returns What the slot holds now
 */
export const setMeal = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const date = dateArgument(args, 'date');
    const slot = slotArgument(args, 'slot');
    const wanted = objectListArgument(args, 'dishes', MAX_DISHES_PER_SLOT).map((item, index) => ({
        dishId: numberArgument(item, 'dishId', { min: 1, max: Number.MAX_SAFE_INTEGER }),
        servingsEaten: normalizeServings(numberArgument(item, 'servings', { min: 0.1, max: MAX_SERVINGS, fallback: 1 })),
        index,
    }));

    const dishes = await loadDishes(context);
    const known = new Set(dishes.map(dish => dish.id));
    const unknown = wanted.filter(item => !known.has(item.dishId)).map(item => item.dishId);
    if (unknown.length > 0) {
        throw new ToolInputError(`No dish has the id ${unknown.join(', ')}. list_dishes shows the dishes there are.`);
    }

    const plans = await readParts(context, DATA_KEYS.mealPlans, { from: date, to: date });
    const storedDay = plans.get(date);
    const day: Record<string, unknown> = isObject(storedDay) ? { ...storedDay } : {};
    const stored = slotEntries(day[slot]);
    // set_meal sets the slot's dishes; one-off meals in it stay (ADR 0019).
    const oneOffs = stored.filter(entry => typeof entry.dishId !== 'number');
    const previous = stored.filter(entry => typeof entry.dishId === 'number');

    // Reuse an entry of the same dish once each, so a planned meal stays checked off.
    const now = context.now();
    const reused = new Set<Record<string, unknown>>();
    const entries = wanted.map(item => {
        const match = previous.find(entry => entry.dishId === item.dishId && !reused.has(entry));
        if (match) {
            reused.add(match);
            return { ...match, servingsEaten: item.servingsEaten };
        }
        return { entryId: newEntryId(now + item.index), dishId: item.dishId, servingsEaten: item.servingsEaten, consumedAt: null };
    });

    const slotEntriesAfter = [...entries, ...oneOffs];
    if (slotEntriesAfter.length > 0) day[slot] = slotEntriesAfter;
    else delete day[slot];
    await writeParts(context, DATA_KEYS.mealPlans, new Map([[date, Object.keys(day).length > 0 ? day : null]]));
    return { date, slot, entries: slotEntriesAfter };
};

/**
 * clear_meal: removes the meals of one slot, or of the whole day.
 * @param context - Who is asking
 * @param args - `date`, and `slot` (leave it out to clear the whole day)
 * @returns How many entries were removed
 */
export const clearMeal = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const date = dateArgument(args, 'date');
    const slot = optionalSlotArgument(args, 'slot');

    const plans = await readParts(context, DATA_KEYS.mealPlans, { from: date, to: date });
    const storedDay = plans.get(date);
    const day: Record<string, unknown> = isObject(storedDay) ? { ...storedDay } : {};
    const slots = slot === null ? Object.keys(day) : [slot];

    let removed = 0;
    for (const key of slots) {
        removed += slotEntries(day[key]).length;
        delete day[key];
    }
    if (removed > 0 || (slot === null && storedDay !== undefined)) {
        await writeParts(context, DATA_KEYS.mealPlans, new Map([[date, Object.keys(day).length > 0 ? day : null]]));
    }
    return { date, slot, removed };
};

/**
 * A dish's totals from its ingredient lines, as the web backend adds them up.
 * @param lines - Ingredient lines with grams
 * @param ingredients - The ingredients, by id
 * @returns Totals for the whole recipe
 */
export const dishTotals = (lines: DishIngredient[], ingredients: Map<number, Ingredient>):
    Pick<Dish, 'totalCalories' | 'totalProtein' | 'totalCarbs' | 'totalFat' | 'totalPrice'> => {
    const totals = { totalCalories: 0, totalProtein: 0, totalCarbs: 0, totalFat: 0, totalPrice: 0 };
    for (const line of lines) {
        const ingredient = ingredients.get(line.ingredientId);
        if (!ingredient) continue;
        const share = line.grams / GRAMS_PER_100;
        totals.totalCalories += Number(ingredient.caloriesPer100g || 0) * share;
        totals.totalProtein += Number(ingredient.proteinPer100g || 0) * share;
        totals.totalCarbs += Number(ingredient.carbsPer100g || 0) * share;
        totals.totalFat += Number(ingredient.fatPer100g || 0) * share;
        totals.totalPrice += (Number(ingredient.pricePerKg || 0) / GRAMS_PER_KG) * line.grams;
    }
    return totals;
};

/**
 * add_dish: a new dish made of stored ingredients.
 * @param context - Who is asking
 * @param args - `name`, `servings` (portions the recipe yields) and `ingredients` ([{ ingredientId, grams }])
 * @returns The new dish's id and totals
 */
export const addDish = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const name = textArgument(args, 'name', MAX_DISH_NAME_LENGTH);
    const servings = numberArgument(args, 'servings', { min: 1, max: MAX_SERVINGS, fallback: 1 });
    const dish = await createDish(context, name, servings, dishLinesArgument(args, 'ingredients'));
    return { id: dish.id, name, servings, totalCalories: Math.round(dish.totalCalories), totalProtein: Math.round(dish.totalProtein) };
};

/**
 * A recipe's ingredient lines from a tool argument: [{ ingredientId, grams }], at least one.
 * @param args - The tool's arguments
 * @param name - The argument holding the lines
 * @returns The lines
 */
export const dishLinesArgument = (args: ToolArguments, name: string): DishIngredient[] => {
    const lines: DishIngredient[] = objectListArgument(args, name, MAX_DISH_INGREDIENTS).map(item => ({
        ingredientId: numberArgument(item, 'ingredientId', { min: 1, max: Number.MAX_SAFE_INTEGER }),
        grams: numberArgument(item, 'grams', { min: 0.1, max: MAX_GRAMS }),
    }));
    if (lines.length === 0) throw new ToolInputError(`"${name}" must name at least one ingredient.`);
    return lines;
};

/**
 * Saves a new dish made of stored ingredients, its totals worked out from them.
 * @param context - Who is asking
 * @param name - The dish's name
 * @param servings - Portions the recipe yields
 * @param lines - Its ingredients, grams in the whole recipe
 * @returns The saved dish
 */
export const createDish = async (context: ToolContext, name: string, servings: number, lines: DishIngredient[]): Promise<Dish> => {
    const [ingredients, dishes] = await Promise.all([loadIngredients(context), loadDishes(context)]);
    const ingredientsById = new Map(ingredients.map(ingredient => [ingredient.id, ingredient]));
    const unknown = lines.filter(line => !ingredientsById.has(line.ingredientId)).map(line => line.ingredientId);
    if (unknown.length > 0) {
        throw new ToolInputError(`No ingredient has the id ${unknown.join(', ')}. list_ingredients shows the ingredients there are.`);
    }

    // Ids are the time of creation, always above every stored id, as in the app.
    const now = context.now();
    const id = Math.max(now, ...dishes.map(dish => dish.id + 1));
    const createdAt = new Date(now).toISOString();
    const dish: Dish = { id, name, servings, ingredients: lines, ...dishTotals(lines, ingredientsById), image: null, mealKind: null, createdAt, updatedAt: createdAt };

    await writeParts(context, DATA_KEYS.dishes, new Map([[String(id), dish]]));
    return dish;
};

/** The most kcal 100 g of anything can hold (pure fat). */
export const MAX_CALORIES_PER_100G = 900;
/** The longest ingredient name. */
export const MAX_INGREDIENT_NAME_LENGTH = 100;
/** The most grams in one package. */
export const MAX_PACKAGE_GRAMS = 100000;
/** The highest price of one package, in euros. */
export const MAX_PACKAGE_PRICE = 10000;
const DEFAULT_PACKAGE_GRAMS = 1000;

/**
 * add_ingredient: a new ingredient with what 100 g hold, for instance read
 * from a nutrition label photo or looked up. Refuses a name already used, so
 * the same food does not end up twice.
 * @param context - Who is asking
 * @param args - `name`, per 100 g `calories`, `protein`, `carbs`, `fat`, and optionally
 * `sugar`, `fibre`, `gramsPerPackage` and `pricePerPackage` (for the shopping list)
 * @returns The new ingredient's id, ready for add_dish
 */
export const addIngredient = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const name = textArgument(args, 'name', MAX_INGREDIENT_NAME_LENGTH);
    const caloriesPer100g = numberArgument(args, 'calories', { min: 0, max: MAX_CALORIES_PER_100G });
    const proteinPer100g = numberArgument(args, 'protein', { min: 0, max: GRAMS_PER_100 });
    const carbsPer100g = numberArgument(args, 'carbs', { min: 0, max: GRAMS_PER_100 });
    const fatPer100g = numberArgument(args, 'fat', { min: 0, max: GRAMS_PER_100 });
    const gramsPerPackage = numberArgument(args, 'gramsPerPackage', { min: 1, max: MAX_PACKAGE_GRAMS, fallback: DEFAULT_PACKAGE_GRAMS });
    const pricePerPackage = numberArgument(args, 'pricePerPackage', { min: 0, max: MAX_PACKAGE_PRICE, fallback: 0 });

    const ingredients = await loadIngredients(context);
    const sameName = ingredients.find(ingredient => ingredient.name.trim().toLowerCase() === name.toLowerCase());
    if (sameName) {
        throw new ToolInputError(`An ingredient named "${sameName.name}" already exists, with the id ${sameName.id}.`);
    }

    // Ids are the time of creation, always above every stored id, as in the app.
    const now = context.now();
    const id = Math.max(now, ...ingredients.map(ingredient => ingredient.id + 1));
    const createdAt = new Date(now).toISOString();
    const ingredient: Ingredient = {
        id, name, caloriesPer100g, proteinPer100g, carbsPer100g, fatPer100g,
        ...sugarFibreArgument(args, GRAMS_PER_100),
        gramsPerPackage, pricePerPackage,
        // The app works the price per kg out on every save, the same way.
        pricePerKg: pricePerPackage / (gramsPerPackage / GRAMS_PER_KG),
        gramsInStock: 0, storeSection: null, createdAt, updatedAt: createdAt,
    };

    await writeParts(context, DATA_KEYS.ingredients, new Map([[String(id), ingredient]]));
    return { id, name, per100g: { calories: caloriesPer100g, protein: proteinPer100g, carbs: carbsPer100g, fat: fatPer100g } };
};
