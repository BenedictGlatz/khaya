/**
 * The MCP tools that correct what the user saved: an ingredient's values, a
 * dish's recipe, deleting ingredients no dish uses, and deleting a week preset. A dish's totals are always worked
 * out again from its ingredients, and changing an ingredient does that for
 * every dish using it, so the planner shows the corrected kcal at once.
 */
import type { Dish, DishIngredient, Ingredient } from '@core/storage/types';
import { loadDishes, loadIngredients } from './readTools';
import { ToolInputError, numberArgument, objectListArgument, textArgument } from './toolInput';
import type { ToolArguments } from './toolInput';
import { DATA_KEYS, readList, writeParts } from './userRecords';
import type { ToolContext } from './userRecords';
import {
    GRAMS_PER_100, GRAMS_PER_KG, MAX_CALORIES_PER_100G, MAX_DISH_INGREDIENTS, MAX_DISH_NAME_LENGTH, MAX_GRAMS,
    MAX_INGREDIENT_NAME_LENGTH, MAX_PACKAGE_GRAMS, MAX_PACKAGE_PRICE, MAX_SERVINGS, dishTotals,
} from './writeTools';

const MAX_ID = Number.MAX_SAFE_INTEGER;
const MAX_PRESET_ID_LENGTH = 100;
/** The most ingredients one delete_ingredients call removes. */
export const MAX_DELETED_INGREDIENTS = 200;

const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

// An optional text: the current value when the argument is missing.
const textOrCurrent = (args: ToolArguments, name: string, maxLength: number, current: string): string =>
    (args[name] === undefined || args[name] === null ? current : textArgument(args, name, maxLength));

/**
 * A dish with its totals worked out again from the given ingredients.
 * @param dish - The dish as stored
 * @param ingredientsById - Every ingredient, by id
 * @param updatedAt - When it changed, as an ISO time
 * @returns The dish with fresh totals
 */
const withFreshTotals = (dish: Dish, ingredientsById: Map<number, Ingredient>, updatedAt: string): Dish => {
    const lines = Array.isArray(dish.ingredients) ? dish.ingredients : [];
    return { ...dish, ...dishTotals(lines, ingredientsById), updatedAt };
};

/**
 * update_ingredient: changes any of an ingredient's name, values per 100 g,
 * package size and price; what is left out stays. Every dish using it gets
 * its totals worked out again.
 * @param context - Who is asking
 * @param args - `id`, and any of `name`, `calories`, `protein`, `carbs`, `fat`, `gramsPerPackage`, `pricePerPackage`
 * @returns The ingredient as it is now, and the dishes whose totals changed
 */
export const updateIngredient = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const id = numberArgument(args, 'id', { min: 1, max: MAX_ID });
    const [ingredients, dishes] = await Promise.all([loadIngredients(context), loadDishes(context)]);
    const current = ingredients.find(ingredient => ingredient.id === id);
    if (!current) throw new ToolInputError(`No ingredient has the id ${id}. list_ingredients shows the ingredients there are.`);

    const name = textOrCurrent(args, 'name', MAX_INGREDIENT_NAME_LENGTH, current.name);
    const sameName = ingredients.find(other => other.id !== id && other.name.trim().toLowerCase() === name.toLowerCase());
    if (sameName) throw new ToolInputError(`Another ingredient is already named "${sameName.name}" (id ${sameName.id}).`);

    const gramsPerPackage = numberArgument(args, 'gramsPerPackage', { min: 1, max: MAX_PACKAGE_GRAMS, fallback: current.gramsPerPackage });
    const pricePerPackage = numberArgument(args, 'pricePerPackage', { min: 0, max: MAX_PACKAGE_PRICE, fallback: current.pricePerPackage });
    const updatedAt = new Date(context.now()).toISOString();
    const updated: Ingredient = {
        ...current,
        name,
        caloriesPer100g: numberArgument(args, 'calories', { min: 0, max: MAX_CALORIES_PER_100G, fallback: current.caloriesPer100g }),
        proteinPer100g: numberArgument(args, 'protein', { min: 0, max: GRAMS_PER_100, fallback: current.proteinPer100g }),
        carbsPer100g: numberArgument(args, 'carbs', { min: 0, max: GRAMS_PER_100, fallback: current.carbsPer100g }),
        fatPer100g: numberArgument(args, 'fat', { min: 0, max: GRAMS_PER_100, fallback: current.fatPer100g }),
        gramsPerPackage,
        pricePerPackage,
        // The app works the price per kg out on every save, the same way.
        pricePerKg: pricePerPackage / (gramsPerPackage / GRAMS_PER_KG),
        updatedAt,
    };

    // The dishes holding this ingredient, with totals from its new values.
    const ingredientsById = new Map(ingredients.map(ingredient => [ingredient.id, ingredient.id === id ? updated : ingredient]));
    const changedDishes = dishes
        .filter(dish => Array.isArray(dish.ingredients) && dish.ingredients.some(line => line.ingredientId === id))
        .map(dish => withFreshTotals(dish, ingredientsById, updatedAt));

    await writeParts(context, DATA_KEYS.ingredients, new Map([[String(id), updated]]));
    if (changedDishes.length > 0) {
        await writeParts(context, DATA_KEYS.dishes, new Map(changedDishes.map(dish => [String(dish.id), dish])));
    }
    return {
        id,
        name,
        per100g: { calories: updated.caloriesPer100g, protein: updated.proteinPer100g, carbs: updated.carbsPer100g, fat: updated.fatPer100g },
        dishesRecalculated: changedDishes.map(dish => dish.name),
    };
};

/**
 * delete_ingredients: removes ingredients on every device. All or nothing: an
 * unknown id, or an ingredient a dish still uses, stops the whole call, and the
 * answer names those dishes, so Claude changes them first (update_dish) and no
 * dish is left pointing at an ingredient that is gone.
 * @param context - Who is asking
 * @param args - `ids`, the ingredient ids to delete
 * @returns The names of the deleted ingredients
 */
export const deleteIngredients = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const value = args.ids;
    const isIdList = Array.isArray(value) && value.length > 0 && value.length <= MAX_DELETED_INGREDIENTS
        && value.every(id => Number.isInteger(id) && (id as number) >= 1 && (id as number) <= MAX_ID);
    if (!isIdList) throw new ToolInputError(`"ids" must be a list of 1 to ${MAX_DELETED_INGREDIENTS} ingredient ids.`);
    const ids = new Set(value as number[]);

    const [ingredients, dishes] = await Promise.all([loadIngredients(context), loadDishes(context)]);
    const byId = new Map(ingredients.map(ingredient => [ingredient.id, ingredient]));
    const unknown = [...ids].filter(id => !byId.has(id));
    if (unknown.length > 0) {
        throw new ToolInputError(`No ingredient has the id ${unknown.join(', ')}. list_ingredients shows the ingredients there are.`);
    }

    // For every ingredient a dish still uses: which dishes.
    const usedIn: string[] = [];
    for (const id of ids) {
        const dishNames = dishes
            .filter(dish => Array.isArray(dish.ingredients) && dish.ingredients.some(line => line.ingredientId === id))
            .map(dish => `${dish.name} (id ${dish.id})`);
        if (dishNames.length > 0) usedIn.push(`${byId.get(id)?.name ?? id} is used by ${dishNames.join(', ')}`);
    }
    if (usedIn.length > 0) {
        throw new ToolInputError(`Nothing was deleted: ${usedIn.join('; ')}. `
            + 'Take it out of those dishes with update_dish (or ask the user), then delete it.');
    }

    // Removed records: every device drops the ingredients on its next pull.
    await writeParts(context, DATA_KEYS.ingredients, new Map([...ids].map(id => [String(id), null])));
    return { deleted: [...ids].map(id => byId.get(id)?.name) };
};

/**
 * update_dish: changes any of a dish's name, portions and ingredient list
 * (given, the list replaces the old one); its totals are worked out again.
 * @param context - Who is asking
 * @param args - `id`, and any of `name`, `servings`, `ingredients` ([{ ingredientId, grams }])
 * @returns The dish's id, name, portions and new totals
 */
export const updateDish = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const id = numberArgument(args, 'id', { min: 1, max: MAX_ID });
    const [dishes, ingredients] = await Promise.all([loadDishes(context), loadIngredients(context)]);
    const current = dishes.find(dish => dish.id === id);
    if (!current) throw new ToolInputError(`No dish has the id ${id}. list_dishes shows the dishes there are.`);

    let lines: DishIngredient[] = Array.isArray(current.ingredients) ? current.ingredients : [];
    if (args.ingredients !== undefined && args.ingredients !== null) {
        lines = objectListArgument(args, 'ingredients', MAX_DISH_INGREDIENTS).map(item => ({
            ingredientId: numberArgument(item, 'ingredientId', { min: 1, max: MAX_ID }),
            grams: numberArgument(item, 'grams', { min: 0.1, max: MAX_GRAMS }),
        }));
        if (lines.length === 0) throw new ToolInputError('"ingredients" must name at least one ingredient.');
    }
    const ingredientsById = new Map(ingredients.map(ingredient => [ingredient.id, ingredient]));
    const unknown = lines.filter(line => !ingredientsById.has(line.ingredientId)).map(line => line.ingredientId);
    if (unknown.length > 0) {
        throw new ToolInputError(`No ingredient has the id ${unknown.join(', ')}. list_ingredients shows the ingredients there are.`);
    }

    const changed: Dish = {
        ...current,
        name: textOrCurrent(args, 'name', MAX_DISH_NAME_LENGTH, current.name),
        servings: numberArgument(args, 'servings', { min: 1, max: MAX_SERVINGS, fallback: current.servings || 1 }),
        ingredients: lines,
    };
    const dish = withFreshTotals(changed, ingredientsById, new Date(context.now()).toISOString());
    await writeParts(context, DATA_KEYS.dishes, new Map([[String(id), dish]]));
    return { id, name: dish.name, servings: dish.servings, totalCalories: Math.round(dish.totalCalories), totalProtein: Math.round(dish.totalProtein) };
};

/**
 * delete_preset: removes a saved week preset on every device. Planned weeks it
 * was applied to keep their meals.
 * @param context - Who is asking
 * @param args - `presetId`
 * @returns The deleted preset's name
 */
export const deletePreset = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const presetId = textArgument(args, 'presetId', MAX_PRESET_ID_LENGTH);
    const presets = await readList(context, DATA_KEYS.weekPresets);
    const preset = presets.find(item => isObject(item) && item.id === presetId);
    if (!isObject(preset)) throw new ToolInputError(`No preset has the id ${presetId}. list_presets shows the presets there are.`);
    // A removed record: every device drops the preset on its next pull.
    await writeParts(context, DATA_KEYS.weekPresets, new Map([[presetId, null]]));
    return { deleted: preset.name };
};
