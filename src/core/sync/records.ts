/**
 * The web app's data as the cloud sync sees it: single records instead of the
 * whole stored entries (ADR 0016).
 *
 * The web backend keeps each collection as one entry (all ingredients in one
 * text). Syncing whole entries would let an ingredient added on the phone and
 * one added on the PC overwrite each other, so each entry is split into
 * records: lists by the id of each item, maps (date → value) by key, anything
 * else whole. Joining the records gives back an equivalent entry.
 */

/** A stored data entry's key, such as `@fit_fuel_ingredients`. */
export type DataKey = string;

/** Which part of an entry a record is: an item's id, a map key, or '' for the whole entry. */
export type RecordPart = string;

/** The part name of a record holding a whole entry. */
export const WHOLE_ENTRY = '';

/** Entries kept as lists of items with an `id`, split one record per item. */
const LIST_KEYS: ReadonlySet<DataKey> = new Set([
    '@fit_fuel_ingredients',
    '@fit_fuel_dishes',
    '@fit_fuel_week_presets',
]);

/** Entries kept as maps (mostly date → value), split one record per key. */
const MAP_KEYS: ReadonlySet<DataKey> = new Set([
    '@fit_fuel_weight_history',
    '@fit_fuel_weight_deletions',
    '@fit_fuel_daily_data',
    '@fit_fuel_day_targets',
    '@fit_fuel_meal_plans',
    // By id (ADR 0049).
    '@fit_fuel_training_splits',
    '@fit_fuel_exercises',
    '@fit_fuel_workouts',
    // By device, by day and device, and by day (ADR 0079).
    '@fit_fuel_tree_plantings',
    '@fit_fuel_tree_waterings',
    '@fit_fuel_tree_points',
]);

// Between key and part in a record id; a character no key or part contains.
const ID_SEPARATOR = '\u001f';

// Between an item's id and its count in the part of a second item with the same
// id: the second item with id 5 is part '5~2'. Ids the app makes never hold it.
const DUPLICATE_MARK = '~';

/**
 * The id of one record, unique across all entries.
 * @param key - The entry's key
 * @param part - The part within the entry
 * @returns The record id
 */
export const recordId = (key: DataKey, part: RecordPart): string => `${key}${ID_SEPARATOR}${part}`;

/**
 * The entry key and part a record id stands for.
 * @param id - A record id made by {@link recordId}
 * @returns The key and the part
 */
export const splitRecordId = (id: string): { key: DataKey; part: RecordPart } => {
    const at = id.indexOf(ID_SEPARATOR);
    return at < 0 ? { key: id, part: WHOLE_ENTRY } : { key: id.slice(0, at), part: id.slice(at + 1) };
};

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const parse = (text: string): unknown => {
    try {
        return JSON.parse(text);
    } catch {
        return undefined;
    }
};

// A list item's id as a part name, or null when the item has none.
const itemId = (item: unknown): string | null => {
    if (!isPlainObject(item)) return null;
    const id = item.id;
    return typeof id === 'number' || typeof id === 'string' ? String(id) : null;
};

/**
 * Splits one stored entry into its records. A list or map that is not what it
 * should be (unreadable, or items without ids) stays one whole record, so
 * nothing is ever lost by splitting. Items sharing an id (older versions could
 * give two items one id) each keep a record of their own, the later ones under
 * '<id>~2', '<id>~3', …: kept whole, such a list would lose another device's
 * change to one of its items, since item records win over a whole one (#224).
 * @param key - The entry's key
 * @param text - The entry's stored text
 * @returns Part → the record's text
 */
export const splitEntry = (key: DataKey, text: string): Map<RecordPart, string> => {
    const whole = new Map([[WHOLE_ENTRY, text]]);

    if (LIST_KEYS.has(key)) {
        const list = parse(text);
        if (!Array.isArray(list)) return whole;
        const parts = new Map<RecordPart, string>();
        for (const item of list) {
            const id = itemId(item);
            if (id === null) return whole;
            let part = id;
            for (let count = 2; parts.has(part); count++) part = `${id}${DUPLICATE_MARK}${count}`;
            parts.set(part, JSON.stringify(item));
        }
        return parts;
    }

    if (MAP_KEYS.has(key)) {
        const map = parse(text);
        if (!isPlainObject(map)) return whole;
        const parts = new Map<RecordPart, string>();
        for (const [mapKey, value] of Object.entries(map)) {
            parts.set(mapKey, JSON.stringify(value));
        }
        return parts;
    }

    return whole;
};

// Numbers in numeric order, then texts in text order: for ids made from the
// time of creation this is the order the items were added in.
const compareBaseIds = (a: string, b: string): number => {
    const numberA = Number(a);
    const numberB = Number(b);
    const aIsNumber = a !== '' && Number.isFinite(numberA);
    const bIsNumber = b !== '' && Number.isFinite(numberB);
    if (aIsNumber && bIsNumber) return numberA - numberB;
    if (aIsNumber !== bIsNumber) return aIsNumber ? -1 : 1;
    return a < b ? -1 : a > b ? 1 : 0;
};

// A part's item id, and which item with that id it is (1 for the first).
const readPart = (part: string): { id: string; count: number } => {
    const at = part.lastIndexOf(DUPLICATE_MARK);
    const count = at < 0 ? NaN : Number(part.slice(at + 1));
    return Number.isInteger(count) && count >= 2 ? { id: part.slice(0, at), count } : { id: part, count: 1 };
};

// By item id, and items sharing an id in the order they were stored.
const compareIds = (a: string, b: string): number => {
    const partA = readPart(a);
    const partB = readPart(b);
    return compareBaseIds(partA.id, partB.id) || partA.count - partB.count;
};

/**
 * Joins the records of one entry back into the text to store.
 * @param key - The entry's key
 * @param parts - Part → the record's text; may be empty
 * @returns The entry's text, or null when no record is left and the entry goes away
 */
export const joinEntry = (key: DataKey, parts: ReadonlyMap<RecordPart, string>): string | null => {
    // Item records win over a whole record left from before the entry could be split.
    const itemParts = [...parts.keys()].filter(part => part !== WHOLE_ENTRY);
    if (itemParts.length === 0) return parts.get(WHOLE_ENTRY) ?? null;

    if (LIST_KEYS.has(key)) {
        const items = itemParts.sort(compareIds).map(part => parse(parts.get(part) ?? 'null'));
        return JSON.stringify(items);
    }

    // A map; any other key never has item parts, but a map is the safe reading.
    const map: Record<string, unknown> = {};
    for (const part of itemParts.sort()) {
        map[part] = parse(parts.get(part) ?? 'null');
    }
    return JSON.stringify(map);
};

/**
 * Splits all stored entries into records.
 * @param entries - Key → stored text, as the backup export gives them
 * @returns Record id → the record's text
 */
export const entriesToRecords = (entries: Readonly<Record<DataKey, string>>): Map<string, string> => {
    const records = new Map<string, string>();
    for (const [key, text] of Object.entries(entries)) {
        for (const [part, value] of splitEntry(key, text)) {
            records.set(recordId(key, part), value);
        }
    }
    return records;
};

/**
 * The stored text of each entry touched by some records, rebuilt from all records.
 * @param records - Record id → text, every record after the changes
 * @param touchedKeys - The keys whose entries changed
 * @returns Key → new text, or null for an entry that is gone
 */
export const recordsToEntries = (
    records: ReadonlyMap<string, string>,
    touchedKeys: Iterable<DataKey>,
): Record<DataKey, string | null> => {
    const wanted = new Set(touchedKeys);
    const partsByKey = new Map<DataKey, Map<RecordPart, string>>();
    for (const key of wanted) partsByKey.set(key, new Map());
    for (const [id, value] of records) {
        const { key, part } = splitRecordId(id);
        partsByKey.get(key)?.set(part, value);
    }
    const entries: Record<DataKey, string | null> = {};
    for (const [key, parts] of partsByKey) {
        entries[key] = joinEntry(key, parts);
    }
    return entries;
};

/**
 * The records that differ between two states: added, changed or removed.
 * @param current - Record id → text now
 * @param previous - Record id → text at the last sync
 * @returns The ids of the records that differ
 */
export const changedRecordIds = (current: ReadonlyMap<string, string>, previous: ReadonlyMap<string, string>): string[] => {
    const changed: string[] = [];
    for (const [id, value] of current) {
        if (previous.get(id) !== value) changed.push(id);
    }
    for (const id of previous.keys()) {
        if (!current.has(id)) changed.push(id);
    }
    return changed;
};
