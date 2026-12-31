// The tree through the storage API on the web backend, and what two devices make of it through the sync (ADR 0080).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { treeOf } from '@core/tree';
import type { Tree, TreeRecords } from '@core/tree';
import { FakeDevice, FakeServer } from '@core/sync/fakeSync.test-helper';
import { exportAllDataFromDB } from '../web/maintenance';
import { loadTreeRecordsFromDB } from '../web/tree';
import type * as TreeApi from './tree';

jest.mock('../database', () => ({ initDatabase: jest.fn(async () => true), ...jest.requireActual('../web/tree') }));

const KEYS = { plantings: '@fit_fuel_tree_plantings', waterings: '@fit_fuel_tree_waterings', points: '@fit_fuel_tree_points' } as const;
const MORNING = new Date(2027, 2, 28, 8, 0);

// A device starts the app: its own id, and nothing remembered from the one before.
const api = (): typeof TreeApi => {
    let loaded: typeof TreeApi | undefined;
    jest.isolateModules(() => { loaded = jest.requireActual<typeof TreeApi>('./tree'); });
    if (!loaded) throw new Error('not loaded');
    return loaded;
};
const load = async (): Promise<TreeRecords> => {
    const records = await loadTreeRecordsFromDB();
    if (!records) throw new Error('unreadable');
    return records;
};

beforeEach(() => AsyncStorage.clear());

describe('on one device', () => {
    it('plants once and for good', async () => {
        const { plantSeed } = api();
        expect(await plantSeed('lantern', MORNING)).toBe(true);
        expect(await plantSeed('moon', new Date(2027, 2, 29))).toBe(true);
        expect(treeOf(await load(), '2027-03-28').planting?.seed).toBe('lantern');
    });

    it('adds several waterings of a day, also when they come at once', async () => {
        const { savePointsOfDay, waterTree } = api();
        await savePointsOfDay('2027-03-28', 100);
        await Promise.all([waterTree(50, MORNING), waterTree(20, MORNING), waterTree(5, new Date(2027, 2, 28, 23, 59))]);
        expect(treeOf(await load(), '2027-03-28')).toMatchObject({ heightCm: 75, todayCm: 75, waitingPoints: 25 });
    });

    it('goes by the local day, right up to midnight and in the night the clocks change', async () => {
        const { waterTree } = api();
        await waterTree(10, new Date(2027, 2, 27, 23, 59, 59));
        await waterTree(20, new Date(2027, 2, 28, 0, 0, 0));
        await waterTree(30, new Date(2027, 2, 28, 3, 30));
        const records = await load();
        expect(Object.values(records.waterings).map(({ date, points }) => [date, points])).toEqual([['2027-03-27', 10], ['2027-03-28', 50]]);
    });

    it('is part of a backup, but the device\'s id is not', async () => {
        await api().waterTree(10, MORNING);
        const backup = await exportAllDataFromDB();
        const id = await AsyncStorage.getItem('@app_device_id');
        expect(id).toBeTruthy();
        expect(Object.keys(backup?.platform === 'web' ? backup.entries : {})).toEqual([KEYS.waterings]);
    });

    it('leaves unreadable records alone instead of starting over', async () => {
        await AsyncStorage.setItem(KEYS.waterings, '{broken');
        const { plantSeed, waterTree } = api();
        expect(await waterTree(10, MORNING)).toBe(false);
        expect(await plantSeed('moon', MORNING)).toBe(false);
        expect(await AsyncStorage.getItem(KEYS.waterings)).toBe('{broken');
    });
});

describe('two devices', () => {
    let phone: FakeDevice;
    let pc: FakeDevice;
    const ids = new Map<FakeDevice, string>();

    // Lets a device use the app: its entries are in the storage meanwhile.
    const use = async (device: FakeDevice, action: (tree: typeof TreeApi) => Promise<unknown>): Promise<void> => {
        await AsyncStorage.clear();
        await AsyncStorage.multiSet(Object.entries(device.entries));
        const id = ids.get(device);
        if (id) await AsyncStorage.setItem('@app_device_id', id);
        await action(api());
        ids.set(device, (await AsyncStorage.getItem('@app_device_id')) ?? '');
        for (const key of Object.values(KEYS)) {
            const text = await AsyncStorage.getItem(key);
            if (text !== null) device.entries[key] = text;
        }
        device.clock += 1000;
    };
    const treeOn = (device: FakeDevice, today = '2027-03-28'): Tree => {
        const read = (key: string): Record<string, never> => JSON.parse(device.entries[key] ?? '{}');
        return treeOf({ plantings: read(KEYS.plantings), waterings: read(KEYS.waterings), points: read(KEYS.points) }, today);
    };
    const syncAll = async (): Promise<void> => {
        for (const device of [phone, pc, phone, pc]) expect((await device.sync()).status).toBe('synced');
    };

    beforeEach(async () => {
        const server = new FakeServer();
        phone = new FakeDevice(server);
        pc = new FakeDevice(server);
        ids.clear();
        await use(phone, async (tree) => {
            await tree.plantSeed('curl', new Date(2027, 2, 1));
            await tree.savePointsOfDay('2027-03-28', 80);
        });
        await syncAll();
    });

    it('both count when they water offline on the same day, and nothing counts twice', async () => {
        await use(phone, (tree) => tree.waterTree(50, MORNING));
        await use(pc, (tree) => tree.waterTree(20, MORNING));
        await use(phone, (tree) => tree.waterTree(10, MORNING));
        await syncAll();
        expect(treeOn(phone)).toEqual(treeOn(pc));
        expect(treeOn(phone)).toMatchObject({ heightCm: 80, todayCm: 80, waitingPoints: 0 });
        // However often they sync.
        await syncAll();
        expect(treeOn(pc).heightCm).toBe(80);
    });

    it('make up with the next points for the same ones poured on both', async () => {
        await use(phone, (tree) => tree.waterTree(80, MORNING));
        await use(pc, (tree) => tree.waterTree(80, MORNING));
        await syncAll();
        expect(treeOn(phone)).toMatchObject({ heightCm: 160, waitingPoints: 0 });
        await use(phone, (tree) => tree.savePointsOfDay('2027-03-29', 100));
        await syncAll();
        expect(treeOn(pc, '2027-03-29')).toMatchObject({ heightCm: 160, waitingPoints: 20 });
    });

    it('agree on the seed planted first, when both planted offline', async () => {
        const server = new FakeServer();
        phone = new FakeDevice(server);
        pc = new FakeDevice(server);
        // Something of the account is on both already.
        phone.setIngredients([{ id: 1, name: 'Oats' }]);
        await syncAll();
        await use(pc, (tree) => tree.plantSeed('moon', new Date(2027, 2, 2)));
        await use(phone, (tree) => tree.plantSeed('lantern', new Date(2027, 2, 1)));
        await syncAll();
        expect([treeOn(phone).planting?.seed, treeOn(pc).planting?.seed]).toEqual(['lantern', 'lantern']);
    });

    it('name the day each by its own time zone, and the height stays the same', async () => {
        await use(phone, (tree) => tree.waterTree(30, new Date(2027, 2, 28, 23, 0)));
        await use(pc, (tree) => tree.waterTree(30, new Date(2027, 2, 29, 5, 0)));
        await syncAll();
        expect(treeOn(phone)).toMatchObject({ heightCm: 60, todayCm: 30 });
        expect(treeOn(pc, '2027-03-29')).toMatchObject({ heightCm: 60, todayCm: 30 });
    });
});
