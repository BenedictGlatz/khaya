// Takes back what the AI chat changed (#559): the records as they were before, put back on this device; the
// next sync carries them to the account.
import { applyDataEntries, exportAllData } from '@core/storage';
import { announceDataChange, syncNow } from './cloudSync';
import { changedRecordIds, entriesToRecords, recordsToEntries, splitRecordId } from './records';

/** The records of all data at one moment: record id → text. */
export type Records = ReadonlyMap<string, string>;

// What arrives or is worked out by itself may fall into the same moment and is not the chat's: weigh-ins from
// Apple Health, and the tree with its points.
const NEVER_UNDONE = ['@fit_fuel_weight', '@fit_fuel_tree'];

/**
 * All records as they are now.
 * @returns The records, or null where there are none to compare (the native app, or unreadable data)
 */
export const takeRecords = async (): Promise<Records | null> => {
    const contents = await exportAllData();
    return contents?.platform === 'web' ? entriesToRecords(contents.entries) : null;
};

/**
 * Puts back what changed between two moments. A record that was changed once more since then is left alone.
 * @param before - The records before the changes
 * @param after - The records after them
 * @returns True if they are back
 */
export const undoChanges = async (before: Records, after: Records): Promise<boolean> => {
    const now = await takeRecords();
    if (!now) return false;
    const next = new Map(now);
    const touched = new Set<string>();
    for (const id of changedRecordIds(after, before)) {
        const { key } = splitRecordId(id);
        if (NEVER_UNDONE.some(start => key.startsWith(start)) || now.get(id) !== after.get(id)) continue;
        const old = before.get(id);
        if (old === undefined) next.delete(id);
        else next.set(id, old);
        touched.add(key);
    }
    if (touched.size === 0) return false;
    if (!await applyDataEntries(recordsToEntries(next, touched))) return false;
    announceDataChange();
    void syncNow();
    return true;
};
