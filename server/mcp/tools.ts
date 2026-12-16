/**
 * The tools the MCP endpoint offers Claude: their names, what they do in words
 * Claude reads to choose one, the arguments they take (JSON Schema), and the
 * function that runs each.
 */
import { MAX_PLAN_DAYS, getTargets, getWeekPlan, listDishes, listIngredients } from './readTools';
import { MEAL_TOOLS } from './mealTools';
import { checkMeal } from './checkTools';
import { getWeightHistory } from './weightTools';
import { setPhase } from './phaseTools';
import { getPlanningNotes, updatePlanningNotes } from './notesTools';
import { MAX_CLAUDE_NOTES_LENGTH } from '@core/constants';
import { MAX_DELETED_DISHES, deleteDishes } from './dishTools';
import { SECTION_TOOLS } from './sectionTools';
import { MAX_SHOPPING_DAYS, getShoppingList } from './shoppingTools';
import { DATE, GRAMS_PER_100G, INGREDIENT_LINES, NO_ARGUMENTS, SLOT, WEEK_START } from './toolSchemas';
import type { Tool } from './toolSchemas';
import { MAX_DELETED_INGREDIENTS, deleteIngredients, deletePreset, updateDish, updateIngredient } from './editTools';
import { applyPreset, listPresets, savePreset } from './presetTools';
import { getPlannerWeeks } from './weekTools';
import { MAX_CALORIES_PER_100G, MAX_DISHES_PER_SLOT, addDish, addIngredient, clearMeal, setMeal } from './writeTools';

export type { Tool } from './toolSchemas';

/** Every tool, in the order `tools/list` returns them. */
export const TOOLS: readonly Tool[] = [
    {
        name: 'get_planning_notes',
        title: 'Read the planning notes',
        description: 'The user\'s planning notes, written in the app (Settings → Claude): how they like to eat, e.g. '
            + 'muesli in the morning, bread at lunch, a warm dinner. Read them before planning or suggesting meals, and '
            + 'follow them.',
        inputSchema: NO_ARGUMENTS,
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
        run: getPlanningNotes,
    },
    {
        name: 'update_planning_notes',
        title: 'Change the planning notes',
        description: 'Replaces the user\'s planning notes with a new text, when the user asks you to remember a lasting '
            + 'preference ("remember: dinner warm") or to change one. Read them first with get_planning_notes and keep '
            + 'what still holds, in the user\'s own style; the user sees and edits them in the app.',
        inputSchema: {
            type: 'object',
            properties: { notes: { type: 'string', maxLength: MAX_CLAUDE_NOTES_LENGTH, description: 'The whole new text.' } },
            required: ['notes'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true },
        run: updatePlanningNotes,
    },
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
            + 'portion holds (kcal, protein, carbs, fat) and its ingredients with grams. Meals are planned with these ids. '
            + 'usualSlots says how often the user planned it for breakfast, lunch, dinner or a snack over the last 8 weeks '
            + 'and the next 2, lastPlanned the latest day (both null: not planned lately). Plan dishes in the meals the user '
            + 'usually has them in, and vary what was planned recently.',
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
                start: { ...DATE, description: 'The first day, YYYY-MM-DD; for a week, its start from get_planner_weeks (the user\'s shopping day, not necessarily Monday).' },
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
    ...MEAL_TOOLS,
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
        name: 'delete_dishes',
        title: 'Delete dishes',
        description: 'Deletes saved dishes on every device. Confirm with the user which dishes to delete first. If a dish '
            + 'is planned from today on or is in a week preset, nothing is deleted and the answer names those days and '
            + 'presets; after asking the user, plan something else there or call again with removeFromPlans true, '
            + 'which takes those meals out of the planner and the presets too. Past days stay as they were.',
        inputSchema: {
            type: 'object',
            properties: {
                ids: {
                    type: 'array',
                    items: { type: 'integer', minimum: 1 },
                    minItems: 1,
                    maxItems: MAX_DELETED_DISHES,
                    description: 'Dish ids from list_dishes.',
                },
                removeFromPlans: {
                    type: 'boolean',
                    description: 'Also take the dishes out of the planner from today on and out of the presets. Default false.',
                },
                today: { ...DATE, description: "The user's date (YYYY-MM-DD), if known; else the server's." },
            },
            required: ['ids'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false },
        run: deleteDishes,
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
        name: 'delete_ingredients',
        title: 'Delete ingredients',
        description: 'Deletes saved ingredients on every device, for instance duplicates or ones the user no longer buys. '
            + 'An ingredient a dish still uses is not deleted: then nothing is deleted and the answer names those dishes; '
            + 'take it out of them with update_dish first (or swap in another ingredient), after asking the user. '
            + 'Confirm with the user which ingredients to delete before calling this.',
        inputSchema: {
            type: 'object',
            properties: {
                ids: {
                    type: 'array',
                    items: { type: 'integer', minimum: 1 },
                    minItems: 1,
                    maxItems: MAX_DELETED_INGREDIENTS,
                    description: 'Ingredient ids from list_ingredients.',
                },
            },
            required: ['ids'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false },
        run: deleteIngredients,
    },
    {
        name: 'save_preset',
        title: 'Save a week as a preset',
        description: 'Saves the meals planned in a week under a name, as the app\'s "save this week" does: which meals '
            + 'are in which slot of which day, with their portions, tuned amounts and one-off meals (not check-offs). '
            + 'Use the week\'s start from get_planner_weeks.',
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
            + 'planned meals with the preset\'s meals, their portions, tuned amounts and one-off meals; days the preset '
            + 'leaves empty keep theirs. Adjust single meals with set_meal or tune_meal afterwards, for instance to fit '
            + 'each day to the daily target.',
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
    {
        name: 'check_meal',
        title: 'Check off a meal as eaten',
        description: 'Marks planned meals as eaten, as the checkbox in the planner does ("I had my breakfast"), or with '
            + 'eaten false as not eaten again. Give the meal\'s entryId from get_week_plan, or a slot to check off every '
            + 'meal in it. Eaten meals count towards the day\'s eaten kcal on Start. Use the user\'s date.',
        inputSchema: {
            type: 'object',
            properties: {
                date: DATE,
                entryId: { type: 'string', minLength: 1, maxLength: 64, description: 'A meal\'s entryId from get_week_plan.' },
                slot: { ...SLOT, description: 'Instead of entryId: every meal planned in this slot.' },
                eaten: { type: 'boolean', default: true, description: 'false marks the meals as not eaten.' },
            },
            required: ['date'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
        run: checkMeal,
    },
    {
        name: 'get_weight_history',
        title: 'Read the weight history',
        description: 'The user\'s weigh-ins in a range of days (default: the last 90), oldest first, with the latest one, '
            + 'monthly averages and the trend: kg per week over the last 4 weeks before the latest weigh-in, from a '
            + 'straight line through them (negative: losing; null with too few weigh-ins). Includes weigh-ins from '
            + 'Apple Health the app has not taken in yet. Compare the trend with the phase from get_targets, e.g. a cut '
            + 'usually aims at about 0.5 to 1 % of the body weight per week.',
        inputSchema: {
            type: 'object',
            properties: {
                from: { ...DATE, description: 'The first day (YYYY-MM-DD). Default: 90 days before "to".' },
                to: { ...DATE, description: 'The last day (YYYY-MM-DD). Default: today.' },
                today: { ...DATE, description: "The user's date (YYYY-MM-DD), if known; else the server's." },
            },
            additionalProperties: false,
        },
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
        run: getWeightHistory,
    },
    {
        name: 'set_phase',
        title: 'Switch the goal phase',
        description: 'Switches the goal phase between bulk, cut and maintenance, as the phase picker on Start does, and '
            + 'optionally sets its first and last day; dates left out stay. The daily targets follow at once; the answer '
            + 'gives the daily kcal before and after. Ask the user before switching, and say what the target becomes.',
        inputSchema: {
            type: 'object',
            properties: {
                phase: { type: 'string', enum: ['bulk', 'cut', 'maintenance'] },
                start: { ...DATE, description: 'The phase\'s first day (YYYY-MM-DD).' },
                end: { ...DATE, description: 'The phase\'s last day (YYYY-MM-DD).' },
            },
            required: ['phase'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
        run: setPhase,
    },
    ...SECTION_TOOLS,
    {
        name: 'get_shopping_list',
        title: 'Read the shopping list',
        description: 'What to buy for the meals planned in a range of days, worked out as the app\'s shopping list does: '
            + 'the grams the planned dishes need (tuned meals with their tuned amounts; one-off meals add nothing), '
            + 'minus what is in stock, in whole packages with their price, grouped by store section in the store\'s '
            + 'order (section null: none set). By default the 7 days from today, as in the app. For "this week" or '
            + '"next week" give the week\'s start from get_planner_weeks: weeks start on the user\'s shopping day.',
        inputSchema: {
            type: 'object',
            properties: {
                from: { ...DATE, description: 'The first day (YYYY-MM-DD). Default: today.' },
                days: { type: 'integer', minimum: 1, maximum: MAX_SHOPPING_DAYS, description: 'How many days. Default 7.' },
                today: { ...DATE, description: "The user's date (YYYY-MM-DD), if known; else the server's." },
            },
            additionalProperties: false,
        },
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
        run: getShoppingList,
    },
];
