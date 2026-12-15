/**
 * The MCP tools for week presets: saved weeks of meals the user can lay over
 * any week. They read and write `@fit_fuel_week_presets` in the web backend's
 * format (one record per preset; `days` maps the day's place in the week,
 * '0' to '6', to slot → dish ids), and apply a preset as the app does: each day
 * the preset holds replaces that day of the week, the other days stay.
 */
import { mealEntryNutrition } from '@core/calculations';
import type { WeekPreset, WeekPresetDays } from '@core/storage/types';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { loadDishes, slotEntries } from './readTools';
import { ToolInputError, dateArgument, textArgument } from './toolInput';
import type { ToolArguments } from './toolInput';
import { DATA_KEYS, readList, readParts, writeParts } from './userRecords';
import type { ToolContext } from './userRecords';
import { newEntryId } from './writeTools';

const DAYS_PER_WEEK = 7;
const MAX_PRESET_NAME_LENGTH = 100;
const MAX_PRESET_ID_LENGTH = 100;
// The random part of a new preset id, as the web backend makes it.
const PRESET_ID_RANDOM_BASE = 36;
const PRESET_ID_RANDOM_LENGTH = 9;

const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * The seven dates of a week.
 * @param start - The first day, YYYY-MM-DD
 * @returns The dates, first day first
 */
const weekDates = (start: string): string[] => {
    const dates: string[] = [];
    for (let offset = 0; offset < DAYS_PER_WEEK; offset++) {
        dates.push(toLocalISODate(addDays(fromLocalISODate(start), offset)));
    }
    return dates;
};

/**
 * Every stored preset that has an id, a name and days.
 * @param context - Who is asking
 * @returns The presets, oldest first
 */
const loadPresets = async (context: ToolContext): Promise<WeekPreset[]> => {
    const items = await readList(context, DATA_KEYS.weekPresets);
    return items.filter((item): item is WeekPreset =>
        isObject(item) && typeof item.id === 'string' && typeof item.name === 'string' && isObject(item.days));
};

/**
 * The dish ids of a stored preset slot, whatever format it was saved in.
 * @param slot - A slot of a preset day: a list of ids, or one id (older format)
 * @returns The dish ids
 */
const presetDishIds = (slot: unknown): number[] =>
    (Array.isArray(slot) ? slot : [slot]).filter((id): id is number => typeof id === 'number');

/**
 * list_presets: each preset with its days, the dishes in them and their kcal,
 * so Claude can pick the one closest to the user's target.
 * @param context - Who is asking
 * @returns The presets for Claude
 */
export const listPresets = async (context: ToolContext): Promise<unknown> => {
    const [presets, dishes] = await Promise.all([loadPresets(context), loadDishes(context)]);
    const dishesById = new Map(dishes.map(dish => [dish.id, dish]));

    return {
        presets: presets.map(preset => {
            const days = Object.entries(preset.days)
                .sort(([a], [b]) => Number(a) - Number(b))
                .map(([dayKey, slots]) => {
                    let calories = 0;
                    const meals: Record<string, { dishId: number; dish: string | null }[]> = {};
                    for (const [slot, value] of Object.entries(isObject(slots) ? slots : {})) {
                        meals[slot] = presetDishIds(value).map(dishId => {
                            const dish = dishesById.get(dishId);
                            calories += mealEntryNutrition(dish, 1).calories;
                            return { dishId, dish: dish?.name ?? null };
                        });
                    }
                    return { dayOfWeek: Number(dayKey), meals, calories: Math.round(calories) };
                });
            const plannedCalories = days.reduce((sum, day) => sum + day.calories, 0);
            return {
                id: preset.id,
                name: preset.name,
                days,
                averageCaloriesPerPlannedDay: days.length > 0 ? Math.round(plannedCalories / days.length) : 0,
            };
        }),
    };
};

/**
 * save_preset: the meals of a planned week, saved under a name, as the app's
 * "save this week" does (dish ids only; portions and check-offs are not kept).
 * @param context - Who is asking
 * @param args - `name`, and `start`: the week's first day
 * @returns The new preset's id and how many days it holds
 */
export const savePreset = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const name = textArgument(args, 'name', MAX_PRESET_NAME_LENGTH);
    const start = dateArgument(args, 'start');
    const dates = weekDates(start);
    const plans = await readParts(context, DATA_KEYS.mealPlans, { from: start, to: dates[dates.length - 1] ?? start });

    const days: WeekPresetDays = {};
    dates.forEach((date, dayIndex) => {
        const stored = plans.get(date);
        const slots: Record<string, number[]> = {};
        for (const [slot, value] of Object.entries(isObject(stored) ? stored : {})) {
            // One-off meals have no dish to keep in a preset.
            const dishIds = slotEntries(value)
                .map(entry => entry.dishId)
                .filter((dishId): dishId is number => typeof dishId === 'number');
            if (dishIds.length > 0) slots[slot] = dishIds;
        }
        if (Object.keys(slots).length > 0) days[String(dayIndex)] = slots;
    });
    if (Object.keys(days).length === 0) {
        throw new ToolInputError(`The week from ${start} holds no planned meals, so there is nothing to save.`);
    }

    const now = context.now();
    const random = Math.random().toString(PRESET_ID_RANDOM_BASE).slice(2, 2 + PRESET_ID_RANDOM_LENGTH);
    const preset: WeekPreset = { id: `${now}_${random}`, name, days, createdAt: new Date(now).toISOString() };
    await writeParts(context, DATA_KEYS.weekPresets, new Map([[preset.id, preset]]));
    return { id: preset.id, name, start, plannedDays: Object.keys(days).length };
};

/**
 * apply_preset: lays a preset over a week. Each day the preset holds replaces
 * that day's meals (one portion of each dish, not eaten yet); days the preset
 * leaves empty keep what they had. Dishes deleted since are left out.
 * @param context - Who is asking
 * @param args - `presetId`, and `start`: the first day of the week to fill
 * @returns The days filled, and the ids of dishes that no longer exist
 */
export const applyPreset = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const presetId = textArgument(args, 'presetId', MAX_PRESET_ID_LENGTH);
    const start = dateArgument(args, 'start');
    const [presets, dishes] = await Promise.all([loadPresets(context), loadDishes(context)]);
    const preset = presets.find(item => item.id === presetId);
    if (!preset) throw new ToolInputError(`No preset has the id ${presetId}. list_presets shows the presets there are.`);

    const knownDishes = new Set(dishes.map(dish => dish.id));
    const missingDishes = new Set<number>();
    const dates = weekDates(start);
    const changes = new Map<string, unknown>();
    const now = context.now();
    let entryCount = 0;

    for (const [dayKey, slots] of Object.entries(preset.days)) {
        const date = dates[Number(dayKey)];
        if (!date) continue;
        const day: Record<string, unknown[]> = {};
        for (const [slot, value] of Object.entries(isObject(slots) ? slots : {})) {
            const entries = [];
            for (const dishId of presetDishIds(value)) {
                if (!knownDishes.has(dishId)) {
                    missingDishes.add(dishId);
                    continue;
                }
                entries.push({ entryId: newEntryId(now + entryCount), dishId, servingsEaten: 1, consumedAt: null });
                entryCount += 1;
            }
            if (entries.length > 0) day[slot] = entries;
        }
        changes.set(date, Object.keys(day).length > 0 ? day : null);
    }

    await writeParts(context, DATA_KEYS.mealPlans, changes);
    return { preset: preset.name, filledDays: [...changes.keys()].sort(), missingDishIds: [...missingDishes] };
};
