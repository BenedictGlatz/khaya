/**
 * check_meal: Claude marks planned meals as eaten, or as not eaten again (#221),
 * as the checkbox in the planner does: an eaten meal carries the time it was
 * checked off (`consumedAt`), and counts towards the day's eaten kcal.
 */
import { isOneOff, loadDishes, slotEntries } from './readTools';
import { ToolInputError, dateArgument, optionalSlotArgument, textArgument } from './toolInput';
import type { ToolArguments } from './toolInput';
import { DATA_KEYS, readParts, writeParts } from './userRecords';
import type { ToolContext } from './userRecords';
import { DATE, SLOT } from './toolSchemas';
import type { Tool } from './toolSchemas';

// Entry ids are made by the app and are short; anything longer is no entry id.
const MAX_ENTRY_ID_LENGTH = 64;

const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * check_meal: marks one planned meal (by `entryId`) or every meal of a slot as
 * eaten or not. A meal already in that state keeps its check-off time.
 * @param context - Who is asking
 * @param args - `date`, `entryId` or `slot`, and `eaten` (default true)
 * @returns The meals changed, with their names and whether they count as eaten now
 */
export const checkMeal = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const date = dateArgument(args, 'date');
    const hasEntryId = args.entryId !== undefined && args.entryId !== null;
    const entryId = hasEntryId ? textArgument(args, 'entryId', MAX_ENTRY_ID_LENGTH) : null;
    const slot = optionalSlotArgument(args, 'slot');
    if ((entryId === null) === (slot === null)) throw new ToolInputError('Give either "entryId" or "slot".');
    if (args.eaten !== undefined && typeof args.eaten !== 'boolean') throw new ToolInputError('"eaten" must be true or false.');
    const eaten = args.eaten !== false;

    const [plans, dishes] = await Promise.all([readParts(context, DATA_KEYS.mealPlans, { from: date, to: date }), loadDishes(context)]);
    const stored = plans.get(date);
    const day: Record<string, unknown> = isObject(stored) ? { ...stored } : {};
    const dishNames = new Map(dishes.map(dish => [dish.id, dish.name]));
    const checkedAt = new Date(context.now()).toISOString();

    // Every entry asked for gets the new state; the slots holding one are written back.
    const meals: { entryId: string; slot: string; name: string; eaten: boolean }[] = [];
    let anyChanged = false;
    for (const [slotName, slotValue] of Object.entries(day)) {
        if (slot !== null && slotName !== slot) continue;
        const entries = slotEntries(slotValue);
        let changed = false;
        const updated = entries.map(entry => {
            if (entryId !== null && String(entry.entryId) !== entryId) return entry;
            const name = isOneOff(entry.oneOff) ? entry.oneOff.name : dishNames.get(Number(entry.dishId)) ?? 'unknown dish';
            meals.push({ entryId: String(entry.entryId), slot: slotName, name, eaten });
            const wasEaten = typeof entry.consumedAt === 'string';
            if (wasEaten === eaten) return entry;
            changed = true;
            return { ...entry, consumedAt: eaten ? checkedAt : null };
        });
        if (changed) {
            day[slotName] = updated;
            anyChanged = true;
        }
    }
    if (meals.length === 0) {
        throw new ToolInputError(entryId !== null
            ? `No meal on ${date} has the entryId "${entryId}". get_week_plan shows the planned meals and their entryIds.`
            : `Nothing is planned for ${slot ?? ''} on ${date}.`);
    }
    // Only a real change is written, so the devices have nothing to pull otherwise.
    if (anyChanged) await writeParts(context, DATA_KEYS.mealPlans, new Map([[date, day]]));
    return { date, meals };
};

/** The check-off tool, as `tools/list` returns it. */
export const CHECK_TOOLS: readonly Tool[] = [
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
];
