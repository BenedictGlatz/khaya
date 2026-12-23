/**
 * What every MCP tool is made of, and the pieces of JSON Schema several tools'
 * arguments share (a date, a slot, a recipe's ingredient lines).
 */
import type { ToolArguments } from './toolInput';
import type { ToolContext } from './userRecords';
import { MAX_DISH_INGREDIENTS } from './writeTools';

/** One tool as `tools/list` describes it, plus the function that runs it. */
export interface Tool {
    name: string;
    title: string;
    description: string;
    inputSchema: Record<string, unknown>;
    annotations: { readOnlyHint: boolean; destructiveHint?: boolean; idempotentHint?: boolean };
    run: (context: ToolContext, args: ToolArguments) => Promise<unknown>;
}

/** A calendar date argument. */
export const DATE = { type: 'string', format: 'date', description: 'A calendar date, YYYY-MM-DD.' };
/** A meal slot argument. */
export const SLOT = {
    type: 'string',
    pattern: '^(breakfast|lunch|dinner|supplements|snack[1-9][0-9]{0,2})$',
    description: 'breakfast, lunch, dinner, supplements, or a numbered snack: snack1, snack2, …',
};
/** The arguments of a tool that takes none. */
export const NO_ARGUMENTS = { type: 'object', properties: {}, additionalProperties: false };
/** A planner week's first day. */
export const WEEK_START = { ...DATE, description: 'The first day of the week, YYYY-MM-DD: a start from get_planner_weeks.' };
/** A recipe's ingredient lines: grams of each ingredient in the whole recipe. */
export const INGREDIENT_LINES = {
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

/**
 * A nutrient's grams in 100 g of an ingredient.
 * @param nutrient - The nutrient's name, for the description
 * @returns The argument's schema
 */
export const GRAMS_PER_100G = (nutrient: string): Record<string, unknown> =>
    ({ type: 'number', minimum: 0, maximum: 100, description: `Grams of ${nutrient} in 100 g.` });
