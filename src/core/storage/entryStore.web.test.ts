/**
 * @jest-environment node
 */
// The web's store on a real IndexedDB in memory (fake-indexeddb), started as often as a test needs.
import { IDBFactory } from 'fake-indexeddb';
import type EntryStore from './entryStore.web';

const DISHES = '@fit_fuel_dishes';
const PLANS = '@fit_fuel_meal_plans';
const SHADOW = '@fitfuel_sync_shadow';
const THEME = '@app_theme';

type Store = typeof EntryStore;

// localStorage as far as the store uses it: methods, and its keys as own properties.
const fakeLocalStorage = (): Storage => Object.defineProperties({}, {
    getItem: { value(this: Record<string, string>, key: string) { return this[key] ?? null; } },
    setItem: { value(this: Record<string, string>, key: string, value: string) { this[key] = value; } },
    removeItem: { value(this: Record<string, string>, key: string) { delete this[key]; } },
}) as Storage;

/** The other tabs' ends of the channel. */
let channels: FakeChannel[] = [];
class FakeChannel {
    onmessage: ((event: { data: unknown }) => void) | null = null;
    constructor() { channels.push(this); }
    postMessage(data: unknown): void {
        for (const other of channels) if (other !== this) other.onmessage?.({ data });
    }
    close(): void { channels = channels.filter(other => other !== this); }
}

let local: Storage;
const persist = jest.fn(async () => true);

// A start of the app: fresh modules over what the browser kept.
const start = (): Store => {
    let store: Store | undefined;
    jest.isolateModules(() => {
        store = jest.requireActual<{ default: Store }>('./entryStore.web').default;
    });
    return store as Store;
};

beforeEach(() => {
    local = fakeLocalStorage();
    channels = [];
    Object.assign(globalThis, { window: { localStorage: local }, indexedDB: new IDBFactory(), BroadcastChannel: FakeChannel });
    Object.defineProperty(globalThis, 'navigator', { value: { storage: { persist } }, configurable: true });
});

const breakIndexedDb = (): void => {
    Object.assign(globalThis, { indexedDB: { open: () => { throw new Error('not here'); } } });
};

describe('entryStore on the web', () => {
    it('keeps entries over a restart, and removes them', async () => {
        const first = start();
        await first.setItem(DISHES, '[1]');
        await first.multiSet([[PLANS, '{}'], [SHADOW, '{"a":"b"}']]);
        const second = start();
        expect((await second.getAllKeys()).sort()).toEqual([DISHES, PLANS, SHADOW].sort());
        await second.multiRemove([PLANS]);
        expect(await start().multiGet([DISHES, PLANS])).toEqual([[DISHES, '[1]'], [PLANS, null]]);
    });

    it('takes over localStorage once, leaves the old copy for one start, and the device settings for good', async () => {
        local.setItem(DISHES, '[1]');
        local.setItem(SHADOW, '{}');
        local.setItem(THEME, 'light');
        const first = start();
        expect(await first.getItem(DISHES)).toBe('[1]');
        expect(await first.getItem(THEME)).toBeNull();
        expect(local.getItem(DISHES)).toBe('[1]');
        await first.setItem(DISHES, '[1,2]');

        // The old copy does not come back over newer data.
        expect(await start().getItem(DISHES)).toBe('[1,2]');
        expect(local.getItem(DISHES)).toBeNull();
        expect(local.getItem(SHADOW)).toBeNull();
        expect(local.getItem(THEME)).toBe('light');
        expect(persist).toHaveBeenCalled();
    });

    it('lets a read, a change and a write go undisturbed by others', async () => {
        const store = start();
        await store.setItem(DISHES, '[]');
        const text = await store.getItem(DISHES);
        void store.setItem(DISHES, `${text}!`);
        // Seen at once, before it is on the disk.
        expect(await store.getItem(DISHES)).toBe('[]!');
    });

    it('tells other tabs what changed', async () => {
        const [one, other] = [start(), start()];
        await Promise.all([one.getAllKeys(), other.getAllKeys()]);
        await one.setItem(DISHES, '[7]');
        expect(await other.getItem(DISHES)).toBe('[7]');
        await other.multiRemove([DISHES]);
        expect(await one.getItem(DISHES)).toBeNull();
    });

    it('stays with localStorage when there is no IndexedDB', async () => {
        breakIndexedDb();
        local.setItem(DISHES, '[1]');
        const store = start();
        expect(await store.getItem(DISHES)).toBe('[1]');
        await store.setItem(DISHES, '[2]');
        await store.multiSet([[PLANS, '{}']]);
        await store.multiRemove([PLANS]);
        expect(local.getItem(DISHES)).toBe('[2]');
        expect(local.getItem(PLANS)).toBeNull();
    });

    it('fails, rather than start empty, when the data moved and IndexedDB does not open', async () => {
        await start().setItem(DISHES, '[1]');
        const working = globalThis.indexedDB;
        breakIndexedDb();
        const store = start();
        await expect(store.getItem(DISHES)).rejects.toThrow('not here');
        // It opens after all: the next call has the data.
        globalThis.indexedDB = working;
        expect(await store.getItem(DISHES)).toBe('[1]');
    });

    it('writes again over a new connection when the old one was lost, and brings along what failed', async () => {
        const store = start();
        await store.setItem(DISHES, '[1]');
        const working = globalThis.indexedDB;
        // The connection is lost, as iOS does in the background.
        const transaction = jest.spyOn(jest.requireActual<{ IDBDatabase: { prototype: IDBDatabase } }>('fake-indexeddb').IDBDatabase.prototype, 'transaction');
        transaction.mockImplementationOnce(() => { throw new Error('Connection lost'); });
        await store.setItem(DISHES, '[2]');
        expect(await start().getItem(DISHES)).toBe('[2]');

        // Not even a new connection helps: the write fails, and goes along with the next one.
        breakIndexedDb();
        transaction.mockImplementationOnce(() => { throw new Error('Connection lost'); });
        await expect(store.setItem(PLANS, '{"a":1}')).rejects.toThrow('not here');
        globalThis.indexedDB = working;
        await store.setItem(DISHES, '[3]');
        expect(await start().multiGet([DISHES, PLANS])).toEqual([[DISHES, '[3]'], [PLANS, '{"a":1}']]);
        transaction.mockRestore();
    });
});
