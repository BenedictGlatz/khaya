/**
 * The tools the MCP endpoint offers Claude: their names, what they do in words
 * Claude reads to choose one, the arguments they take (JSON Schema), and the
 * function that runs each.
 */
import { MAX_PLAN_DAYS, getTargets, getWeekPlan, listDishes, listIngredients } from './readTools';
import type { ToolArguments } from './toolInput';
import type { ToolContext } from './userRecords';
import { MAX_DISHES_PER_SLOT, MAX_DISH_INGREDIENTS, addDish, clearMeal, setMeal } from './writeTools';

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
        description: 'Every ingredient the user has saved, with its id and what 100 g hold. Needed to add a dish.',
        inputSchema: NO_ARGUMENTS,
        annotations: { readOnlyHint: true },
        run: listIngredients,
    },
    {
        name: 'get_week_plan',
        title: 'Planned meals',
        description: 'The meals planned for some days in a row, by slot, each with its portions, nutrition and whether '
            + 'it was eaten, plus each day\'s totals.',
        inputSchema: {
            type: 'object',
            properties: {
                start: { ...DATE, description: 'The first day, YYYY-MM-DD.' },
                days: { type: 'integer', minimum: 1, maximum: MAX_PLAN_DAYS, default: 7, description: 'How many days.' },
            },
            required: ['start'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: true },
        run: getWeekPlan,
    },
    {
        name: 'set_meal',
        title: 'Plan a meal',
        description: 'Sets what one meal slot of a day holds: exactly the dishes given, replacing what was planned '
            + 'there. A dish that was already planned there keeps whether it was eaten. An empty list clears the slot.',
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
                ingredients: {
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
                },
            },
            required: ['name', 'ingredients'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false },
        run: addDish,
    },
];
