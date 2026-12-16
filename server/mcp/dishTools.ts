/**
 * delete_dishes: Claude deletes dishes (#219). Planned meals from today on and
 * week presets that use a dish would be left pointing at nothing, so the call
 * stops while there are any and names them, unless Claude is asked to take
 * those meals out along with the dishes. Past days stay as they were, as when
 * a dish is deleted in the app.
 */
import { toLocalISODate } from '@core/utils/dates';
import { fromPresetMeal } from '@core/calculations';
import { loadDishes } from './readTools';
import { ToolInputError, optionalDateArgument } from './toolInput';
import type { ToolArguments } from './toolInput';
import { DATA_KEYS, readList, readParts, writeParts } from './userRecords';
import type { ToolContext } from './userRecords';

const MAX_ID = Number.MAX_SAFE_INTEGER;
/** The most dishes one delete_dishes call removes. */
export const MAX_DELETED_DISHES = 100;
// The last date a plan can hold, as the end of "from today on".
const LAST_DATE = '9999-12-31';

const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

// The dish a stored item of a planned slot or a preset slot stands for, if any.
const dishOf = (item: unknown): number | null => fromPresetMeal(item)?.dishId ?? null;

/**
 * A day or preset day without the meals of the given dishes.
 * @param day - Slot → stored items (a list, or one bare dish id in older data)
 * @param ids - The dishes to take out
 * @returns The day left, its empty slots dropped, and how many meals went
 */
const withoutDishes = (day: Record<string, unknown>, ids: Set<number>): { day: Record<string, unknown>; removed: number } => {
    const left: Record<string, unknown> = {};
    let removed = 0;
    for (const [slot, stored] of Object.entries(day)) {
        const items = Array.isArray(stored) ? stored : [stored];
        const kept = items.filter(item => {
            const dishId = dishOf(item);
            return dishId === null || !ids.has(dishId);
        });
        removed += items.length - kept.length;
        if (kept.length > 0) left[slot] = kept;
    }
    return { day: left, removed };
};

/**
 * delete_dishes: removes dishes on every device. Stops, deleting nothing, for
 * an unknown id, or while a dish is planned from today on or is in a preset,
 * unless `removeFromPlans` is true: then those meals go too.
 * @param context - Who is asking
 * @param args - `ids`, optional `today` (YYYY-MM-DD) and `removeFromPlans`
 * @returns The deleted dishes, and the planned meals and presets changed
 */
export const deleteDishes = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const value = args.ids;
    const isIdList = Array.isArray(value) && value.length > 0 && value.length <= MAX_DELETED_DISHES
        && value.every(id => Number.isInteger(id) && (id as number) >= 1 && (id as number) <= MAX_ID);
    if (!isIdList) throw new ToolInputError(`"ids" must be a list of 1 to ${MAX_DELETED_DISHES} dish ids.`);
    const ids = new Set(value as number[]);
    const removeFromPlans = args.removeFromPlans === true;
    const today = optionalDateArgument(args, 'today') ?? toLocalISODate(new Date(context.now()));

    const dishes = await loadDishes(context);
    const byId = new Map(dishes.map(dish => [dish.id, dish]));
    const unknown = [...ids].filter(id => !byId.has(id));
    if (unknown.length > 0) {
        throw new ToolInputError(`No dish has the id ${unknown.join(', ')}. list_dishes shows the dishes there are.`);
    }

    // The days from today on and the presets that hold one of the dishes, as they would be without them.
    const changedDays = new Map<string, unknown>();
    const usedOn: string[] = [];
    let removedMeals = 0;
    for (const [date, stored] of await readParts(context, DATA_KEYS.mealPlans, { from: today, to: LAST_DATE })) {
        if (!isObject(stored)) continue;
        const { day, removed } = withoutDishes(stored, ids);
        if (removed === 0) continue;
        usedOn.push(date);
        removedMeals += removed;
        changedDays.set(date, Object.keys(day).length > 0 ? day : null);
    }
    const changedPresets = new Map<string, unknown>();
    const presetNames: string[] = [];
    for (const preset of await readList(context, DATA_KEYS.weekPresets)) {
        if (!isObject(preset) || typeof preset.id !== 'string' || !isObject(preset.days)) continue;
        const days: Record<string, unknown> = {};
        let removed = 0;
        for (const [dayIndex, presetDay] of Object.entries(preset.days)) {
            if (!isObject(presetDay)) continue;
            const result = withoutDishes(presetDay, ids);
            removed += result.removed;
            if (Object.keys(result.day).length > 0) days[dayIndex] = result.day;
        }
        if (removed === 0) continue;
        presetNames.push(String(preset.name));
        changedPresets.set(preset.id, { ...preset, days });
    }

    if (!removeFromPlans && (usedOn.length > 0 || presetNames.length > 0)) {
        const places = [
            ...(usedOn.length > 0 ? [`planned on ${usedOn.join(', ')}`] : []),
            ...(presetNames.length > 0 ? [`in the presets ${presetNames.map(name => `"${name}"`).join(', ')}`] : []),
        ];
        throw new ToolInputError(`Nothing was deleted: these dishes are ${places.join(' and ')}. `
            + 'Ask the user, then plan something else there, or call again with removeFromPlans: true to take those meals out too.');
    }

    if (changedDays.size > 0) await writeParts(context, DATA_KEYS.mealPlans, changedDays);
    if (changedPresets.size > 0) await writeParts(context, DATA_KEYS.weekPresets, changedPresets);
    // Removed records: every device drops the dishes on its next pull.
    await writeParts(context, DATA_KEYS.dishes, new Map([...ids].map(id => [String(id), null])));
    return {
        deleted: [...ids].map(id => byId.get(id)?.name),
        removedPlannedMeals: removedMeals,
        changedPresets: presetNames,
    };
};
