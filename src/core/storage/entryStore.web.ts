/**
 * Where the web app keeps its entries: in IndexedDB, which has room for years,
 * unlike the roughly 5 MB of localStorage it used before (ADR 0056).
 *
 * All entries are read into memory once, at the first use; reading answers from
 * there and writing changes both. So a function that reads an entry, changes it
 * and writes it back meets no other one in between, as it was with localStorage.
 * Has the methods of AsyncStorage the backend uses, under the same names.
 */
import { createLogger } from '@core/logger';
import { readAll, writeChanges } from './indexedDb';

const logger = createLogger('entryStore');

// The app's data and the sync's bookkeeping. Theme, language and the pantry's
// view are the device's own (`@app_…`) and stay in localStorage, read at once.
const MOVED_PREFIXES = ['@fit_fuel_', '@fitfuel_sync_'];
// Left in localStorage after the move: a device whose IndexedDB does not open
// then says so, instead of starting empty from localStorage.
const MOVED_MARK = '@fitfuel_moved_to_indexeddb';
const CHANNEL_NAME = 'fitfuel-entries';

type Changes = Array<[string, string | null]>;

const isMovedKey = (key: string): boolean => MOVED_PREFIXES.some(prefix => key.startsWith(prefix));

let entries = new Map<string, string>();
// Keys changed in memory and not stored yet; one that failed goes along with the next write.
let unsaved = new Set<string>();
let opening: Promise<void> | null = null;
let isOpen = false;
// The browser without IndexedDB: the entries stay in localStorage.
let usesLocalStorage = false;
let channel: BroadcastChannel | null = null;
// What other tabs changed while this one was still reading.
let heardWhileOpening: Changes = [];

const localKeys = (): string[] => Object.keys(window.localStorage).filter(isMovedKey);

const applyChanges = (changes: Changes): void => {
    for (const [key, value] of changes) {
        if (value === null) entries.delete(key);
        else entries.set(key, value);
    }
};

// Other tabs keep the entries in memory too, so each change is told to them.
const listenToOtherTabs = (): void => {
    if (typeof BroadcastChannel === 'undefined') return;
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (event: MessageEvent<Changes>) => {
        if (isOpen) applyChanges(event.data);
        else heardWhileOpening.push(...event.data);
    };
};

const readLocalEntries = (): Map<string, string> => {
    const found = new Map<string, string>();
    for (const key of localKeys()) {
        const value = window.localStorage.getItem(key);
        if (value !== null) found.set(key, value);
    }
    return found;
};

/**
 * Reads IndexedDB, and at the first start with it takes over what localStorage
 * holds. The old copy is removed at the start after that, once the new one was
 * read back: until then nothing is lost if the move went wrong.
 */
const open = async (): Promise<void> => {
    listenToOtherTabs();
    try {
        const stored = await readAll();
        entries = stored.entries;
        if (stored.moved) {
            for (const key of localKeys()) window.localStorage.removeItem(key);
        } else {
            const local = readLocalEntries();
            await writeChanges(() => local, { markMoved: true });
            for (const [key, value] of local) entries.set(key, value);
            window.localStorage.setItem(MOVED_MARK, '1');
            logger.info(`Moved ${local.size} entries to IndexedDB`);
        }
    } catch (error) {
        // Moved before: localStorage has nothing (or old data), so starting from it would look like a loss.
        if (window.localStorage.getItem(MOVED_MARK) !== null) throw error;
        logger.warn('IndexedDB cannot be used, staying with localStorage:', error);
        usesLocalStorage = true;
        entries = readLocalEntries();
    }
    applyChanges(heardWhileOpening);
    heardWhileOpening = [];
    isOpen = true;
    // So the browser does not clear the data when the device runs low; it may say no.
    void navigator.storage?.persist?.().catch(() => undefined);
};

const ready = (): Promise<void> => {
    opening ??= open().catch((error: unknown) => {
        // The next call tries again.
        opening = null;
        channel?.close();
        throw error;
    });
    return opening;
};

const saveToLocalStorage = (keys: Iterable<string>): void => {
    for (const key of keys) {
        const value = entries.get(key);
        if (value === undefined) window.localStorage.removeItem(key);
        else window.localStorage.setItem(key, value);
    }
};

const store = async (changes: Changes): Promise<void> => {
    if (!isOpen) await ready();
    // In memory at once, before anything is waited for.
    applyChanges(changes);
    for (const [key] of changes) unsaved.add(key);
    channel?.postMessage(changes);

    const saving = unsaved;
    unsaved = new Set();
    try {
        if (usesLocalStorage) saveToLocalStorage(saving);
        else await writeChanges(() => new Map([...saving].map(key => [key, entries.get(key) ?? null])));
    } catch (error) {
        for (const key of saving) unsaved.add(key);
        throw error;
    }
};

const entryStore = {
    /**
     * Reads one entry.
     * @param key - Its key
     * @returns Its text, or null
     */
    getItem: async (key: string): Promise<string | null> => {
        if (!isOpen) await ready();
        return entries.get(key) ?? null;
    },

    /**
     * Stores one entry.
     * @param key - Its key
     * @param value - Its text
     * @returns When it is stored; fails when it cannot be
     */
    setItem: (key: string, value: string): Promise<void> => store([[key, value]]),

    /**
     * Lists the keys of all entries.
     * @returns The keys
     */
    getAllKeys: async (): Promise<string[]> => {
        if (!isOpen) await ready();
        return [...entries.keys()];
    },

    /**
     * Reads several entries.
     * @param keys - Their keys
     * @returns Each key with its text or null
     */
    multiGet: async (keys: readonly string[]): Promise<Array<[string, string | null]>> => {
        if (!isOpen) await ready();
        return keys.map(key => [key, entries.get(key) ?? null]);
    },

    /**
     * Stores several entries, all or none.
     * @param pairs - Each key with its text
     * @returns When they are stored
     */
    multiSet: (pairs: ReadonlyArray<[string, string]>): Promise<void> => store([...pairs]),

    /**
     * Removes several entries, all or none.
     * @param keys - Their keys
     * @returns When they are gone
     */
    multiRemove: (keys: readonly string[]): Promise<void> => store(keys.map(key => [key, null])),
};

export default entryStore;
