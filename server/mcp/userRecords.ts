/**
 * Reading and writing a user's data for the MCP tools: the same records the
 * devices sync (ADR 0016), so every device pulls what Claude changed like any
 * other edit. A list (dishes, ingredients) has one record per item, a map
 * (meal plans, weight history) one per date, anything else one whole record.
 */
import { pushRecords, readRecord, replaceRecord } from '../sync';
import type { SyncRecordIn } from '../sync';

/** The entries of the web app's storage the tools read and write. */
export const DATA_KEYS = {
    ingredients: '@fit_fuel_ingredients',
    dishes: '@fit_fuel_dishes',
    mealPlans: '@fit_fuel_meal_plans',
    profile: '@fit_fuel_user_profile',
    weightHistory: '@fit_fuel_weight_history',
    weightDeletions: '@fit_fuel_weight_deletions',
    dailyData: '@fit_fuel_daily_data',
    /** The targets days had, by date (ADR 0058). */
    dayTargets: '@fit_fuel_day_targets',
    weekPresets: '@fit_fuel_week_presets',
    /** The training plans, the exercises the user added or changed, and the logged workouts, by id (ADR 0049, 0054). */
    trainingPlans: '@fit_fuel_training_splits',
    exercises: '@fit_fuel_exercises',
    workouts: '@fit_fuel_workouts',
    activePlan: '@fit_fuel_setting_active_split',
    muscleFocus: '@fit_fuel_setting_muscle_focus',
    /** Which cards Start shows, and what they work with (#560). */
    homeCards: '@fit_fuel_setting_home_cards',
    saunaDays: '@fit_fuel_setting_sauna_days',
    saunaWeekdays: '@fit_fuel_setting_sauna_weekdays',
    usualSauna: '@fit_fuel_setting_sauna_usual',
    waterMode: '@fit_fuel_setting_water_card_mode',
    waterGoal: '@fit_fuel_setting_water_goal_glasses',
    waterActivity: '@fit_fuel_setting_water_activity',
    waterPerHour: '@fit_fuel_setting_water_per_strenuous_hour',
    stepsGoal: '@fit_fuel_setting_steps_goal',
    sunscreenMonths: '@fit_fuel_setting_sunscreen_months',
    /** The tree, by device, by watering and by day (ADR 0080). */
    treePlantings: '@fit_fuel_tree_plantings',
    treeWaterings: '@fit_fuel_tree_waterings',
    treePoints: '@fit_fuel_tree_points',
    /** Followed by a date: each day's slot list is an entry of its own. */
    daySlotsPrefix: '@fit_fuel_dynamic_slots_',
} as const;

/** The part name of a record holding a whole entry. */
export const WHOLE_ENTRY = '';

/** Who is asking, and where their records are. */
export interface ToolContext {
    db: D1Database;
    user: string;
    /** The current time in milliseconds; fixed in tests. */
    now: () => number;
}

/** An inclusive range of parts, such as the dates of a week. */
export interface PartRange {
    from: string;
    to: string;
}

const parse = (text: string): unknown => {
    try {
        return JSON.parse(text);
    } catch {
        return undefined;
    }
};

/**
 * The live (not removed) records of one entry, parsed.
 * @param context - Who is asking
 * @param key - The entry's key
 * @param range - Only the parts in this range, if given
 * @returns Part → the record's value; unreadable records are left out
 */
export const readParts = async (context: ToolContext, key: string, range?: PartRange): Promise<Map<string, unknown>> => {
    const statement = range
        ? context.db
            .prepare(`SELECT part, value FROM sync_records
                WHERE user = ? AND data_key = ? AND value IS NOT NULL AND part BETWEEN ? AND ?`)
            .bind(context.user, key, range.from, range.to)
        : context.db
            .prepare('SELECT part, value FROM sync_records WHERE user = ? AND data_key = ? AND value IS NOT NULL')
            .bind(context.user, key);
    const { results } = await statement.all<{ part: string; value: string }>();

    const parts = new Map<string, unknown>();
    for (const { part, value } of results) {
        const parsed = parse(value);
        if (parsed !== undefined) parts.set(part, parsed);
    }
    return parts;
};

/**
 * Several entries that are kept whole, such as settings, in one query.
 * @param context - Who is asking
 * @param keys - The entries' keys
 * @returns Key → its value; one that is not stored is left out
 */
export const readWholeEntries = async (context: ToolContext, keys: readonly string[]): Promise<Map<string, unknown>> => {
    const { results } = await context.db
        .prepare(`SELECT data_key, value FROM sync_records
            WHERE user = ? AND part = ? AND value IS NOT NULL AND data_key IN (SELECT value FROM json_each(?))`)
        .bind(context.user, WHOLE_ENTRY, JSON.stringify(keys))
        .all<{ data_key: string; value: string }>();
    return new Map(results.map(({ data_key: key, value }) => [key, parse(value)]));
};

/**
 * The stored slot lists of some days: which snacks a day has, and the order of
 * its slots (#345). A day never changed has none.
 * @param context - Who is asking
 * @param range - The first and last day
 * @returns Date → the slot keys in order
 */
export const readDaySlots = async (context: ToolContext, range: PartRange): Promise<Map<string, string[]>> => {
    const prefix = DATA_KEYS.daySlotsPrefix;
    const { results } = await context.db
        .prepare(`SELECT data_key, value FROM sync_records
            WHERE user = ? AND part = ? AND value IS NOT NULL AND data_key BETWEEN ? AND ?`)
        .bind(context.user, WHOLE_ENTRY, prefix + range.from, prefix + range.to)
        .all<{ data_key: string; value: string }>();
    const slotsByDate = new Map<string, string[]>();
    for (const { data_key: key, value } of results) {
        const slots = parse(value);
        if (Array.isArray(slots)) slotsByDate.set(key.slice(prefix.length), slots.filter(slot => typeof slot === 'string'));
    }
    return slotsByDate;
};

/**
 * The items of a list entry (dishes, ingredients). A whole record left from
 * before the entry could be split is read only when there are no item records,
 * just as the app joins them.
 * @param context - Who is asking
 * @param key - The list's key
 * @returns The items, oldest first
 */
export const readList = async (context: ToolContext, key: string): Promise<unknown[]> => {
    const parts = await readParts(context, key);
    const itemParts = [...parts.keys()].filter(part => part !== WHOLE_ENTRY);
    if (itemParts.length === 0) {
        const whole = parts.get(WHOLE_ENTRY);
        return Array.isArray(whole) ? whole : [];
    }
    itemParts.sort((a, b) => Number(a) - Number(b));
    return itemParts.map(part => parts.get(part));
};

/**
 * Stores changed records of one entry as the newest version of each, so the
 * devices take them on their next pull.
 * @param context - Who is asking
 * @param key - The entry's key
 * @param changes - Part → the new value, or null to remove the record
 * @returns Nothing; resolves once stored
 */
export const writeParts = async (context: ToolContext, key: string, changes: Map<string, unknown>): Promise<void> => {
    const updatedAt = context.now();
    const records: SyncRecordIn[] = [];
    for (const [part, value] of changes) {
        records.push({ key, part, value: value === null ? null : JSON.stringify(value), updatedAt });
    }
    await pushRecords(context.db, context.user, records);
};

// A device pushes every few seconds at most, so a second try nearly always goes through.
const MAX_CHANGE_TRIES = 5;

/**
 * Changes one record on the basis of what it holds, and works the change out again when a device
 * pushed another version in between, so that nothing logged meanwhile is lost (ADR 0081).
 * @param context - Who is asking
 * @param key - The entry's key
 * @param part - The part of the entry
 * @param change - Gets the stored value (undefined: none) and returns the new one; it may refuse with an error
 * @returns The stored value
 */
export const changePart = async <Value>(
    context: ToolContext, key: string, part: string, change: (stored: unknown) => Value,
): Promise<Value> => {
    for (let attempt = 0; attempt < MAX_CHANGE_TRIES; attempt++) {
        const before = await readRecord(context.db, context.user, key, part);
        const changed = change(before?.value ? parse(before.value) : undefined);
        const value = JSON.stringify(changed);
        if (value === before?.value) return changed;
        // Always newer than what it replaces, also when the device's clock runs ahead of the server's.
        const updatedAt = Math.max(context.now(), (before?.updatedAt ?? 0) + 1);
        if (await replaceRecord(context.db, context.user, { key, part, value, updatedAt }, before)) return changed;
    }
    throw new Error(`The record ${key} kept changing.`);
};
