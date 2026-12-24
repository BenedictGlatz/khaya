/**
 * check_meal: Claude marks planned meals as eaten, or as not eaten again (#221),
 * as the check boxes in the planner do: an eaten meal carries the time it was
 * checked off (`consumedAt`) and counts towards the day's eaten kcal. One meal,
 * a slot, a whole day or several days at once (a week that "went as planned",
 * #245). The ingredients' stock follows the ticks exactly as in the app
 * (`stockAfterMeals`): ticking takes out what the shopping list buys for a
 * meal, unticking puts it back. Ticking also records what the dish is worth now,
 * as the app does, so the past stays when the recipe changes (ADR 0055).
 */
import { eatenRecordAfter, readEatenMeal, recordToShow, stockAfterMeals, toPlannedDishPortions } from '@core/calculations';
import type { PlannedDishUse } from '@core/storage/types';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { isOneOff, loadDishes, loadIngredients, slotEntries, tuningOf } from './readTools';
import { ToolInputError, dateArgument, numberArgument, optionalSlotArgument, textArgument } from './toolInput';
import type { ToolArguments } from './toolInput';
import { DATA_KEYS, readParts, writeParts } from './userRecords';
import type { ToolContext } from './userRecords';
import { DATE, SLOT } from './toolSchemas';
import type { Tool } from './toolSchemas';

// Entry ids are made by the app and are short; anything longer is no entry id.
const MAX_ENTRY_ID_LENGTH = 64;
/** The most days one call ticks off. */
export const MAX_CHECK_DAYS = 31;

const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

// Which meals of the range a call means: one entry, a slot, or all of them.
interface Selection {
    entryId: string | null;
    slot: string | null;
}

const isSelected = (selection: Selection, slotName: string, entry: Record<string, unknown>): boolean =>
    (selection.slot === null || slotName === selection.slot)
    && (selection.entryId === null || String(entry.entryId) === selection.entryId);

/**
 * check_meal: marks one planned meal (by `entryId`), every meal of a slot, or
 * every meal of one or more days as eaten or not. A meal already in that state
 * keeps its check-off time and does not touch the stock again.
 * @param context - Who is asking
 * @param args - `date`; `entryId` or `slot` (neither: the whole day); `days` (whole days only); `eaten` (default true)
 * @returns The meals asked for, whether they count as eaten now, and the stock that changed
 */
export const checkMeal = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const date = dateArgument(args, 'date');
    const hasEntryId = args.entryId !== undefined && args.entryId !== null;
    const entryId = hasEntryId ? textArgument(args, 'entryId', MAX_ENTRY_ID_LENGTH) : null;
    const slot = optionalSlotArgument(args, 'slot');
    if (entryId !== null && slot !== null) throw new ToolInputError('Give "entryId" or "slot", not both.');
    const days = Math.round(numberArgument(args, 'days', { min: 1, max: MAX_CHECK_DAYS, fallback: 1 }));
    if (entryId !== null && days > 1) throw new ToolInputError('"days" goes with whole days or a slot, not with one "entryId".');
    if (args.eaten !== undefined && typeof args.eaten !== 'boolean') throw new ToolInputError('"eaten" must be true or false.');
    const eaten = args.eaten !== false;

    const dates: string[] = [];
    for (let offset = 0; offset < days; offset++) dates.push(toLocalISODate(addDays(fromLocalISODate(date), offset)));
    const lastDate = dates[dates.length - 1] ?? date;
    const [plans, dishes, ingredients] = await Promise.all([
        readParts(context, DATA_KEYS.mealPlans, { from: date, to: lastDate }),
        loadDishes(context),
        loadIngredients(context),
    ]);
    const dishesById = new Map(dishes.map(dish => [dish.id, dish]));
    const checkedAt = new Date(context.now()).toISOString();
    const selection: Selection = { entryId, slot };

    // Every meal asked for gets the new state; the days holding a changed one are written back.
    const meals: { date: string; entryId: string; slot: string; name: string; eaten: boolean }[] = [];
    const changedDays = new Map<string, Record<string, unknown>>();
    const changedDishes: PlannedDishUse[] = [];
    for (const day of dates) {
        const stored = plans.get(day);
        const plan: Record<string, unknown> = isObject(stored) ? { ...stored } : {};
        for (const [slotName, slotValue] of Object.entries(plan)) {
            const entries = slotEntries(slotValue);
            let changed = false;
            const updated = entries.map(entry => {
                if (!isSelected(selection, slotName, entry)) return entry;
                const oneOff = isOneOff(entry.oneOff) ? entry.oneOff : undefined;
                const wasEaten = typeof entry.consumedAt === 'string';
                const dish = oneOff ? undefined : dishesById.get(Number(entry.dishId));
                const shown = recordToShow(entry.eaten, wasEaten, dish !== undefined);
                const name = oneOff?.name ?? shown?.name ?? dish?.name ?? 'unknown dish';
                meals.push({ date: day, entryId: String(entry.entryId), slot: slotName, name, eaten });
                if (wasEaten === eaten) return entry;
                changed = true;
                if (!oneOff && typeof entry.dishId === 'number') {
                    changedDishes.push(toPlannedDishPortions(entry.dishId, entry.servingsEaten, tuningOf(entry.tuning)));
                }
                const { eaten: previous, ...unrecorded } = entry;
                const record = oneOff ? undefined
                    : eatenRecordAfter(eaten, readEatenMeal(previous), dish, tuningOf(entry.tuning), ingredients);
                return { ...unrecorded, consumedAt: eaten ? checkedAt : null, ...(record ? { eaten: record } : {}) };
            });
            if (changed) {
                plan[slotName] = updated;
                changedDays.set(day, plan);
            }
        }
    }
    if (meals.length === 0) {
        const where = days > 1 ? `from ${date} to ${lastDate}` : `on ${date}`;
        throw new ToolInputError(entryId !== null
            ? `No meal on ${date} has the entryId "${entryId}". get_week_plan shows the planned meals and their entryIds.`
            : `Nothing is planned${slot !== null ? ` for ${slot}` : ''} ${where}.`);
    }

    // Only a real change is written, so the devices have nothing to pull otherwise.
    if (changedDays.size > 0) await writeParts(context, DATA_KEYS.mealPlans, changedDays);
    const stockUpdates = stockAfterMeals(changedDishes, dishes, ingredients, eaten);
    const ingredientsById = new Map(ingredients.map(ingredient => [ingredient.id, ingredient]));
    if (stockUpdates.length > 0) {
        const updatedAt = new Date(context.now()).toISOString();
        const records = new Map<string, unknown>();
        for (const update of stockUpdates) {
            const ingredient = ingredientsById.get(update.id);
            if (ingredient) records.set(String(update.id), { ...ingredient, gramsInStock: update.gramsInStock, updatedAt });
        }
        await writeParts(context, DATA_KEYS.ingredients, records);
    }
    return {
        meals,
        stock: stockUpdates.map(update => ({ ingredient: ingredientsById.get(update.id)?.name ?? null, gramsInStock: update.gramsInStock })),
    };
};

/** The check-off tool, as `tools/list` returns it. */
export const CHECK_TOOLS: readonly Tool[] = [
    {
        name: 'check_meal',
        title: 'Check off meals as eaten',
        description: 'Marks planned meals as eaten, as the check boxes in the planner do ("I had my breakfast", "the week '
            + 'went as planned"), or with eaten false as not eaten again. Give a meal\'s entryId from get_week_plan, a slot '
            + 'for every meal in it, or neither for the whole day; with days, the following days too (a week: its start '
            + 'from get_planner_weeks and days 7). Eaten meals count towards the day\'s eaten kcal on Start, and take their '
            + 'ingredients from the stock (unticking puts them back); the answer lists the stock that changed. Use the user\'s date.',
        inputSchema: {
            type: 'object',
            properties: {
                date: { ...DATE, description: 'The (first) day, YYYY-MM-DD.' },
                entryId: { type: 'string', minLength: 1, maxLength: MAX_ENTRY_ID_LENGTH, description: 'A meal\'s entryId from get_week_plan.' },
                slot: { ...SLOT, description: 'Instead of entryId: every meal planned in this slot.' },
                days: { type: 'integer', minimum: 1, maximum: MAX_CHECK_DAYS, default: 1, description: 'How many days from date; not with entryId.' },
                eaten: { type: 'boolean', default: true, description: 'false marks the meals as not eaten.' },
            },
            required: ['date'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
        run: checkMeal,
    },
];
