/**
 * The browser's IndexedDB as a plain store of texts by key: read everything
 * once, then write changes (ADR 0056). Only entryStore.web.ts uses it.
 */
const DATABASE_NAME = 'fitfuel';
const DATABASE_VERSION = 1;
const ENTRIES = 'entries';
// Notes about the store itself, apart from the entries, so nobody takes them for data.
const NOTES = 'notes';
const MOVED_NOTE = 'movedFromLocalStorage';

// Opening can hang for good in some versions of Safari; then it counts as failed.
const OPEN_TIMEOUT_MS = 5000;
const ATTEMPTS = 2;

/** Everything in the store. */
export interface StoredEntries {
    entries: Map<string, string>;
    /** Whether the entries of localStorage were taken over already. */
    moved: boolean;
}

let connection: Promise<IDBDatabase> | null = null;

const openOnce = (): Promise<IDBDatabase> => new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    const timer = setTimeout(() => reject(new Error('Opening the storage took too long')), OPEN_TIMEOUT_MS);
    request.onupgradeneeded = () => {
        request.result.createObjectStore(ENTRIES);
        request.result.createObjectStore(NOTES);
    };
    request.onerror = () => {
        clearTimeout(timer);
        reject(request.error);
    };
    request.onsuccess = () => {
        clearTimeout(timer);
        const database = request.result;
        // Lost while the app was in the background (iOS does that): opened anew at the next use.
        database.onclose = () => { connection = null; };
        // Another tab with a newer version of the app must not wait for this one.
        database.onversionchange = () => {
            database.close();
            connection = null;
        };
        resolve(database);
    };
});

/**
 * Does something with the open database. When it fails, the connection may have
 * been lost in the background, so it is opened anew and tried once more.
 * @param work - What to do
 * @returns What the work gave
 */
const withDatabase = async <T>(work: (database: IDBDatabase) => Promise<T>): Promise<T> => {
    for (let attempt = 1; ; attempt += 1) {
        try {
            connection ??= openOnce();
            return await work(await connection);
        } catch (error) {
            connection = null;
            if (attempt >= ATTEMPTS) throw error;
        }
    }
};

// Resolves once the transaction is on the disk, not when its last request is through.
const finished = (transaction: IDBTransaction): Promise<void> => new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error ?? new Error('The storage gave up writing'));
    transaction.onerror = () => reject(transaction.error);
});

/**
 * Reads every entry.
 * @returns The entries, and whether localStorage was taken over already
 */
export const readAll = (): Promise<StoredEntries> => withDatabase(async database => {
    const transaction = database.transaction([ENTRIES, NOTES], 'readonly');
    const keys = transaction.objectStore(ENTRIES).getAllKeys();
    const values = transaction.objectStore(ENTRIES).getAll();
    const moved = transaction.objectStore(NOTES).get(MOVED_NOTE);
    await finished(transaction);
    const entries = new Map<string, string>();
    keys.result.forEach((key, index) => entries.set(String(key), String(values.result[index])));
    return { entries, moved: moved.result === true };
});

/**
 * Writes changes, all of them or none.
 * @param changes - Gives the new text of each key, or null to remove it. Asked again on a second
 *   try, so an old text never lands on top of a newer one
 * @param options - How to write
 * @param options.markMoved - Also note that localStorage was taken over, in the same step
 * @returns When they are stored
 */
export const writeChanges = (changes: () => ReadonlyMap<string, string | null>, options: { markMoved?: boolean } = {}): Promise<void> => withDatabase(database => {
    const transaction = database.transaction([ENTRIES, NOTES], 'readwrite');
    const store = transaction.objectStore(ENTRIES);
    for (const [key, value] of changes()) {
        if (value === null) store.delete(key);
        else store.put(value, key);
    }
    if (options.markMoved) transaction.objectStore(NOTES).put(true, MOVED_NOTE);
    return finished(transaction);
});
