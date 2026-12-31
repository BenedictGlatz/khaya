/**
 * Brings two changes of one day's tracking data together (ADR 0081).
 *
 * A day is one record for all its cards, so a glass of water noted on the phone and a coffee Claude
 * logged meanwhile change the same record. Here "newer wins" would drop one of them. What both sides
 * started from, the state at the last sync, tells what each of them changed.
 */
import type { DataKey } from './records';

/** The entry whose records are merged, by day; every other record goes to the newer side. */
const DAILY_DATA_KEY: DataKey = '@fit_fuel_daily_data';

type Fields = Record<string, unknown>;

const parseFields = (text: string | undefined): Fields | null => {
    if (text === undefined) return null;
    try {
        const value: unknown = JSON.parse(text);
        return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Fields) : null;
    } catch {
        return null;
    }
};

const isSame = (one: unknown, other: unknown): boolean => JSON.stringify(one) === JSON.stringify(other);
const toNumber = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? value : 0);
const toItems = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const idOf = (item: unknown): unknown => (typeof item === 'object' && item !== null ? (item as Fields).id : undefined);

/** What a field was at the last sync, and what each side made of it. */
interface FieldChange {
    base: unknown;
    local: unknown;
    remote: unknown;
}

// Entries with ids: what either side added stays, what either side took away is gone.
const mergeEntries = ({ base, local, remote }: FieldChange): unknown[] | undefined => {
    const has = (items: unknown, id: unknown): boolean => toItems(items).some(item => idOf(item) === id);
    const kept = toItems(remote).filter(item => has(local, idOf(item)) || !has(base, idOf(item)));
    const added = toItems(local).filter(item => !has(remote, idOf(item)) && !has(base, idOf(item)));
    const merged = [...kept, ...added];
    return merged.length > 0 ? merged : undefined;
};

// The fields where both changes count when both sides made one.
const MERGED_FIELDS: Readonly<Record<string, (change: FieldChange) => unknown>> = {
    caffeineIntakes: mergeEntries,
    alcoholDrinks: mergeEntries,
    // Glasses drunk on both sides add up.
    waterGlasses: ({ base, local, remote }) => Math.max(0, toNumber(remote) + toNumber(local) - toNumber(base)),
    // The higher number counts (ADR 0074), so a typed one never hides what was measured.
    steps: ({ local, remote }) => Math.max(toNumber(local), toNumber(remote)),
    healthSteps: ({ local, remote }) => Math.max(toNumber(local), toNumber(remote)),
};

/** The versions of a record that a merge needs. */
export interface RecordVersions {
    /** The record's text at the last sync, absent when it did not exist. */
    base: string | undefined;
    /** Its text on this device. */
    local: string | undefined;
    /** Its text from the account. */
    remote: string;
}

/**
 * Merges the device's and the account's change of one record, field by field. A field that only one
 * side changed takes that change; where both did, glasses add up, caffeine entries come together, the
 * higher steps count, and for anything else the newer side wins.
 * @param key - The record's entry
 * @param versions - The three versions of the record
 * @param isLocalNewer - Whether the device's change is the newer one
 * @returns The merged text, the account's own text when nothing of the device is missing from it, or
 *   null for a record that is not merged
 */
export const mergeRecord = (key: DataKey, versions: RecordVersions, isLocalNewer: boolean): string | null => {
    if (key !== DAILY_DATA_KEY) return null;
    const local = parseFields(versions.local);
    const remote = parseFields(versions.remote);
    if (!local || !remote) return null;
    const base = parseFields(versions.base) ?? {};

    // Built on the account's fields and in their order, so an equal day gives the very same text.
    const merged: Fields = {};
    for (const field of new Set([...Object.keys(remote), ...Object.keys(local)])) {
        const change: FieldChange = { base: base[field], local: local[field], remote: remote[field] };
        let value: unknown;
        if (isSame(change.local, change.base) || isSame(change.local, change.remote)) value = change.remote;
        else if (isSame(change.remote, change.base)) value = change.local;
        else {
            const mergeField = MERGED_FIELDS[field];
            const newer = isLocalNewer ? change.local : change.remote;
            value = mergeField ? mergeField(change) : newer;
        }
        if (value !== undefined) merged[field] = value;
    }
    return JSON.stringify(merged);
};
