/**
 * Finding one planned meal by its entry id, and writing its day back with the
 * entry changed: shared by the tools that change single planned meals.
 */
import { slotEntries } from './readTools';
import { ToolInputError } from './toolInput';
import { DATA_KEYS, readParts, writeParts } from './userRecords';
import type { ToolContext } from './userRecords';

const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

/** A stored day of the meal plan, and where one of its entries sits. */
export interface FoundEntry {
    day: Record<string, unknown>;
    slot: string;
    entries: Record<string, unknown>[];
    index: number;
    entry: Record<string, unknown>;
}

/**
 * Reads a day of the meal plan and finds the entry with the given id in it.
 * @param context - Who is asking
 * @param date - The day
 * @param entryId - The entry's id, as get_week_plan reports it
 * @returns The day, the entry's slot and the entry
 */
export const findEntry = async (context: ToolContext, date: string, entryId: string): Promise<FoundEntry> => {
    const plans = await readParts(context, DATA_KEYS.mealPlans, { from: date, to: date });
    const stored = plans.get(date);
    const day: Record<string, unknown> = isObject(stored) ? { ...stored } : {};
    for (const [slot, slotValue] of Object.entries(day)) {
        const entries = slotEntries(slotValue);
        const index = entries.findIndex(entry => String(entry.entryId) === entryId);
        const entry = entries[index];
        if (entry) return { day, slot, entries, index, entry };
    }
    throw new ToolInputError(`No meal on ${date} has the entryId "${entryId}". get_week_plan shows the planned meals and their entryIds.`);
};

/**
 * Writes a day back with one entry replaced.
 * @param context - Who is asking
 * @param date - The day
 * @param found - The day and the entry's place, from findEntry
 * @param entry - The entry's new value
 */
export const writeEntry = async (context: ToolContext, date: string, found: FoundEntry, entry: Record<string, unknown>): Promise<void> => {
    const entries = [...found.entries];
    entries[found.index] = entry;
    const day = { ...found.day, [found.slot]: entries };
    await writeParts(context, DATA_KEYS.mealPlans, new Map([[date, day]]));
};
