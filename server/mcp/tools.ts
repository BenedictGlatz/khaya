/**
 * The tools the MCP endpoint offers Claude: their names, what they do in words
 * Claude reads to choose one, the arguments they take (JSON Schema), and the
 * function that runs each.
 */
import { MAX_PLAN_DAYS, getTargets, getWeekPlan, listDishes, listIngredients } from './readTools';
import type { ToolArguments } from './toolInput';
import type { ToolContext } from './userRecords';
import { deletePreset, updateDish, updateIngredient } from './editTools';
import { applyPreset, listPresets, savePreset } from './presetTools';
import { getPlannerWeeks } from './weekTools';
import {
    MAX_CALORIES_PER_100G, MAX_DISHES_PER_SLOT, MAX_DISH_INGREDIENTS, addDish, addIngredient, clearMeal, setMeal,
} from './writeTools';

/** One tool as `tools/list` describes it, plus the function that runs it. */
export interface Tool {
    name: string;
    title: string;
    description: string;
    inputSchema: Record<string, unknown>;
    annotations: { readOnlyHint: boolean; destructiveHint?: boolean; idempotentHint?: boolean };
    run: (context: ToolContext, args: ToolArguments) => Promise<unknown>;
}

const DATE = { type: 'string', format: 'date', description: 'A calendar date, YYYY-MM-DD.' };
const SLOT = {
    type: 'string',
    pattern: '^(breakfast|lunch|dinner|snack[1-9][0-9]{0,2})$',
    description: 'breakfast, lunch, dinner, or a numbered snack: snack1, snack2, …',
};
const NO_ARGUMENTS = { type: 'object', properties: {}, additionalProperties: false };
const WEEK_START = { ...DATE, description: 'The first day of the week, YYYY-MM-DD: a start from get_planner_weeks.' };
const INGREDIENT_LINES = {
    type: 'array',
    minItems: 1,
    maxItems: MAX_DISH_INGREDIENTS,
    items: {
        type: 'object',
        properties: {
            ingredientId: { type: 'integer', description: 'An ingredient id from list_ingredients.' },
            grams: { type: 'number', exclusiveMinimum: 0, description: 'Grams in the whole recipe.' },
        },
        required: ['ingredientId', 'grams'],
        additionalProperties: false,
    },
};
const GRAMS_PER_100G = (nutrient: string) => ({ type: 'number', minimum: 0, maximum: 100, description: `Grams of ${nutrient} in 100 g.` });

/** Every tool, in the order `tools/list` returns them. */
export const TOOLS: readonly Tool[] = [
    {
        name: 'get_targets',
        title: 'Daily targets',
        description: 'The user\'s daily calorie target (kcal) and protein, carb and fat targets (g) in their current goal '
            + 'phase (bulk, cut or maintenance), and how many kcal off the target still count as on target.',
        inputSchema: NO_ARGUMENTS,
        annotations: { readOnlyHint: true },
        run: getTargets,
    },
    {
        name: 'get_planner_weeks',
        title: 'Planner weeks',
        description: 'The user\'s planner weeks start on their shopping day, not necessarily Monday. Returns that '
            + 'weekday and the first and last day of this week and next week. Call it before planning or reading '
            + '"this week", "next week" or "the week"; pass today\'s date as the user sees it, if known.',
        inputSchema: {
            type: 'object',
            properties: { today: { ...DATE, description: 'The user\'s today, YYYY-MM-DD. Without it, the server\'s date (UTC).' } },
            additionalProperties: false,
        },
        annotations: { readOnlyHint: true },
        run: getPlannerWeeks,
    },
    {
        name: 'list_dishes',
        title: 'List dishes',
        description: 'Every dish the user has saved: its id, name, how many portions the recipe yields, what one '
            + 'portion holds (kcal, protein, carbs, fat) and its ingredients with grams. Meals are planned with these ids.',
        inputSchema: NO_ARGUMENTS,
        annotations: { readOnlyHint: true },
        run: listDishes,
    },
    {
        name: 'list_ingredients',
        title: 'List ingredients',
        description: 'Every ingredient the user has saved, with its id and what 100 g hold. Needed to add a dish; '
            + 'check here before add_ingredient, so a food is not added twice.',
        inputSchema: NO_ARGUMENTS,
        annotations: { readOnlyHint: true },
        run: listIngredients,
    },
    {
        name: 'get_week_plan',
        title: 'Planned meals',
        description: 'The meals planned for some days in a row, by slot, each with its portions, nutrition and whether '
            + 'it was eaten, plus each day\'s totals. A dish with `tuning` was adjusted for that meal: those ingredients '
            + 'have their own grams per portion (0: left out), the rest is as in the dish. A meal with `oneOff` has no dish, '
            + 'only its name and nutrition.',
        inputSchema: {
            type: 'object',
            properties: {
                start: { ...DATE, description: 'The first day, YYYY-MM-DD; for a week, its start from get_planner_weeks.' },
                days: { type: 'integer', minimum: 1, maximum: MAX_PLAN_DAYS, default: 7, description: 'How many days.' },
            },
            required: ['start'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: true },
        run: getWeekPlan,
    },
    {
        name: 'list_presets',
        title: 'List week presets',
        description: 'The user\'s saved week presets: for each its id, name, and per day of the week (0 = the week\'s '
            + 'first day) the dishes by slot and their kcal at one portion each, plus the average kcal of its planned '
            + 'days. Use it to pick the preset closest to the user\'s target before apply_preset.',
        inputSchema: NO_ARGUMENTS,
        annotations: { readOnlyHint: true },
        run: listPresets,
    },
    {
        name: 'set_meal',
        title: 'Plan a meal',
        description: 'Sets the dishes one meal slot of a day holds: exactly the dishes given, replacing the dishes '
            + 'planned there. A dish that was already planned there keeps whether it was eaten and its tuning. One-off '
            + 'meals in the slot stay. An empty list removes the slot\'s dishes.',
        inputSchema: {
            type: 'object',
            properties: {
                date: DATE,
                slot: SLOT,
                dishes: {
                    type: 'array',
                    maxItems: MAX_DISHES_PER_SLOT,
                    items: {
                        type: 'object',
                        properties: {
                            dishId: { type: 'integer', description: 'A dish id from list_dishes.' },
                            servings: { type: 'number', exclusiveMinimum: 0, default: 1, description: 'Portions eaten.' },
                        },
                        required: ['dishId'],
                        additionalProperties: false,
                    },
                },
            },
            required: ['date', 'slot', 'dishes'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true },
        run: setMeal,
    },
    {
        name: 'clear_meal',
        title: 'Clear a meal',
        description: 'Removes the planned meals of one slot of a day, or of the whole day when no slot is given.',
        inputSchema: {
            type: 'object',
            properties: { date: DATE, slot: SLOT },
            required: ['date'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true },
        run: clearMeal,
    },
    {
        name: 'add_dish',
        title: 'Add a dish',
        description: 'Saves a new dish made of the user\'s ingredients; its nutrition is worked out from them. '
            + 'Returns the new dish id, ready for set_meal.',
        inputSchema: {
            type: 'object',
            properties: {
                name: { type: 'string', minLength: 1, maxLength: 100 },
                servings: { type: 'number', minimum: 1, default: 1, description: 'Portions the whole recipe yields.' },
                ingredients: INGREDIENT_LINES,
            },
            required: ['name', 'ingredients'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false },
        run: addDish,
    },
    {
        name: 'update_dish',
        title: 'Change a dish',
        description: 'Changes a saved dish: any of its name, the portions the recipe yields, and its ingredient list '
            + '(given, the list replaces the old one; leave it out to keep it). Its nutrition is worked out again. '
            + 'Meals already planned with it show the new values.',
        inputSchema: {
            type: 'object',
            properties: {
                id: { type: 'integer', description: 'A dish id from list_dishes.' },
                name: { type: 'string', minLength: 1, maxLength: 100 },
                servings: { type: 'number', minimum: 1, description: 'Portions the whole recipe yields.' },
                ingredients: { ...INGREDIENT_LINES, description: 'The complete new ingredient list.' },
            },
            required: ['id'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true },
        run: updateDish,
    },
    {
        name: 'add_ingredient',
        title: 'Add an ingredient',
        description: 'Saves a new ingredient with what 100 g hold, for example read from a photo of a nutrition label '
            + 'or from a reliable source; convert per-portion values to 100 g. Refuses a name that already exists. '
            + 'Returns the new ingredient id, ready for add_dish.',
        inputSchema: {
            type: 'object',
            properties: {
                name: { type: 'string', minLength: 1, maxLength: 100 },
                calories: { type: 'number', minimum: 0, maximum: MAX_CALORIES_PER_100G, description: 'kcal in 100 g.' },
                protein: GRAMS_PER_100G('protein'),
                carbs: GRAMS_PER_100G('carbohydrates'),
                fat: GRAMS_PER_100G('fat'),
                gramsPerPackage: { type: 'number', minimum: 1, default: 1000, description: 'Grams in one package, for the shopping list.' },
                pricePerPackage: { type: 'number', minimum: 0, default: 0, description: 'Price of one package in euros, if known.' },
            },
            required: ['name', 'calories', 'protein', 'carbs', 'fat'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false },
        run: addIngredient,
    },
    {
        name: 'update_ingredient',
        title: 'Change an ingredient',
        description: 'Corrects a saved ingredient: any of its name, values per 100 g, package size and price; what is '
            + 'left out stays. Every dish using it gets its nutrition worked out again, so planned meals show the '
            + 'corrected values. Returns the dishes that changed.',
        inputSchema: {
            type: 'object',
            properties: {
                id: { type: 'integer', description: 'An ingredient id from list_ingredients.' },
                name: { type: 'string', minLength: 1, maxLength: 100 },
                calories: { type: 'number', minimum: 0, maximum: MAX_CALORIES_PER_100G, description: 'kcal in 100 g.' },
                protein: GRAMS_PER_100G('protein'),
                carbs: GRAMS_PER_100G('carbohydrates'),
                fat: GRAMS_PER_100G('fat'),
                gramsPerPackage: { type: 'number', minimum: 1, description: 'Grams in one package.' },
                pricePerPackage: { type: 'number', minimum: 0, description: 'Price of one package in euros.' },
            },
            required: ['id'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true },
        run: updateIngredient,
    },
    {
        name: 'save_preset',
        title: 'Save a week as a preset',
        description: 'Saves the meals planned in a week under a name, as the app\'s "save this week" does: which dishes '
            + 'are in which slot of which day (not portions or check-offs). Use the week\'s start from get_planner_weeks.',
        inputSchema: {
            type: 'object',
            properties: { name: { type: 'string', minLength: 1, maxLength: 100 }, start: WEEK_START },
            required: ['name', 'start'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false },
        run: savePreset,
    },
    {
        name: 'apply_preset',
        title: 'Apply a week preset',
        description: 'Lays a preset over a week, as the app does: every day the preset holds replaces that day\'s '
            + 'planned meals (one portion of each dish); days the preset leaves empty keep theirs. Adjust single meals '
            + 'with set_meal afterwards.',
        inputSchema: {
            type: 'object',
            properties: { presetId: { type: 'string', description: 'A preset id from list_presets.' }, start: WEEK_START },
            required: ['presetId', 'start'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true },
        run: applyPreset,
    },
    {
        name: 'delete_preset',
        title: 'Delete a week preset',
        description: 'Deletes a saved week preset on every device. Weeks it was applied to keep their meals.',
        inputSchema: {
            type: 'object',
            properties: { presetId: { type: 'string', description: 'A preset id from list_presets.' } },
            required: ['presetId'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true },
        run: deletePreset,
    },
];
