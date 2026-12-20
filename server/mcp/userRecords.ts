/**
 * Reading and writing a user's data for the MCP tools: the same records the
 * devices sync (ADR 0016), so every device pulls what Claude changed like any
 * other edit. A list (dishes, ingredients) has one record per item, a map
 * (meal plans, weight history) one per date, anything else one whole record.
 */
import { pushRecords } from '../sync';
import type { SyncRecordIn } from '../sync';

/** The entries of the web app's storage the tools read and write. */
export const DATA_KEYS = {
    ingredients: '@fit_fuel_ingredients',
    dishes: '@fit_fuel_dishes',
    mealPlans: '@fit_fuel_meal_plans',
    profile: '@fit_fuel_user_profile',
    weightHistory: '@fit_fuel_weight_history',
    weightDeletions: '@fit_fuel_weight_deletions',
    weekPresets: '@fit_fuel_week_presets',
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
