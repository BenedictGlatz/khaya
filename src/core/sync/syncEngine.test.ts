import { FakeDevice, FakeServer } from './fakeSync.test-helper';
import { noticeLocalChanges, runSync, PUSH_BATCH_RECORDS } from './syncEngine';

const PROFILE = '@fit_fuel_user_profile';

let server: FakeServer;
let phone: FakeDevice;
let pc: FakeDevice;

beforeEach(() => {
    server = new FakeServer();
    phone = new FakeDevice(server);
    pc = new FakeDevice(server);
});

describe('runSync', () => {
    it('uploads a device\'s data to an empty account', async () => {
        phone.setIngredients([{ id: 1, name: 'Oats' }]);
        phone.entries[PROFILE] = '{"name":"Me"}';
        expect(await phone.sync()).toEqual({ status: 'synced', changedLocally: false, replaced: false, user: 'me@example.org' });
        expect(server.records.size).toBe(2);
        expect(phone.state.pending).toEqual({});
    });

    it('fills a new, empty device from the account without asking', async () => {
        phone.setIngredients([{ id: 1, name: 'Oats' }]);
        await phone.sync();
        expect(await pc.sync()).toEqual({ status: 'synced', changedLocally: true, replaced: true, user: 'me@example.org' });
        expect(pc.ingredients()).toEqual([{ id: 1, name: 'Oats' }]);
    });

    it('asks before the account replaces data the device has, and replaces it once agreed', async () => {
        phone.setIngredients([{ id: 1, name: 'Oats' }]);
        await phone.sync();
        pc.setIngredients([{ id: 9, name: 'Only on the PC' }]);
        expect(await pc.sync()).toEqual({ status: 'needs-decision', user: 'me@example.org' });
        expect(pc.ingredients()).toEqual([{ id: 9, name: 'Only on the PC' }]);
        expect(server.records.size).toBe(1);

        expect((await pc.sync({ replaceDeviceData: true })).status).toBe('synced');
        expect(pc.ingredients()).toEqual([{ id: 1, name: 'Oats' }]);
        expect(pc.state.pending).toEqual({});
    });

    it('carries an edit from one device to the other', async () => {
        phone.setIngredients([{ id: 1, name: 'Oats' }]);
        await phone.sync();
        await pc.sync();
        pc.setIngredients([{ id: 1, name: 'Oats' }, { id: 2, name: 'Rice' }]);
        await pc.sync();
        const outcome = await phone.sync();
        expect(outcome).toEqual(expect.objectContaining({ status: 'synced', changedLocally: true, replaced: false }));
        expect(phone.ingredients().map(item => item.name)).toEqual(['Oats', 'Rice']);
    });

    it('keeps items added on both devices between syncs', async () => {
        phone.setIngredients([{ id: 1, name: 'Oats' }]);
        await phone.sync();
        await pc.sync();
        phone.setIngredients([{ id: 1, name: 'Oats' }, { id: 2, name: 'Rice' }]);
        pc.setIngredients([{ id: 1, name: 'Oats' }, { id: 3, name: 'Milk' }]);
        await phone.sync();
        await pc.sync();
        await phone.sync();
        expect(phone.ingredients().map(item => item.name)).toEqual(['Oats', 'Rice', 'Milk']);
        expect(pc.ingredients().map(item => item.name)).toEqual(['Oats', 'Rice', 'Milk']);
    });

    it('lets the later edit of the same item win on both devices', async () => {
        phone.setIngredients([{ id: 1, name: 'Oats' }]);
        await phone.sync();
        await pc.sync();
        phone.setIngredients([{ id: 1, name: 'Phone name' }]);
        pc.clock = phone.clock + 5000;
        pc.setIngredients([{ id: 1, name: 'PC name, later' }]);
        // The phone notices its edit first, but the PC's is newer.
        await noticeLocalChanges(phone.deps());
        await noticeLocalChanges(pc.deps());
        await pc.sync();
        await phone.sync();
        expect(phone.ingredients()).toEqual([{ id: 1, name: 'PC name, later' }]);
        await pc.sync();
        expect(pc.ingredients()).toEqual([{ id: 1, name: 'PC name, later' }]);
    });

    it('removes on the other device what one device removed', async () => {
        phone.setIngredients([{ id: 1, name: 'Oats' }, { id: 2, name: 'Rice' }]);
        await phone.sync();
        await pc.sync();
        phone.setIngredients([{ id: 2, name: 'Rice' }]);
        await phone.sync();
        await pc.sync();
        expect(pc.ingredients()).toEqual([{ id: 2, name: 'Rice' }]);
    });

    it('keeps changes made offline and sends them once online', async () => {
        phone.setIngredients([{ id: 1, name: 'Oats' }]);
        server.problem = 'offline';
        expect(await phone.sync()).toEqual({ status: 'offline' });
        expect(await noticeLocalChanges(phone.deps())).toBe(1);
        server.problem = null;
        expect((await phone.sync()).status).toBe('synced');
        expect(server.records.size).toBe(1);
    });

    it('reports an expired login and changes nothing', async () => {
        phone.setIngredients([{ id: 1, name: 'Oats' }]);
        server.problem = 'signed-out';
        expect(await phone.sync()).toEqual({ status: 'signed-out' });
        expect(phone.ingredients()).toEqual([{ id: 1, name: 'Oats' }]);
    });

    it('sends many changes in several pushes', async () => {
        const many = Array.from({ length: PUSH_BATCH_RECORDS * 2 + 5 }, (_, index) => ({ id: index + 1, name: `Item ${index}` }));
        phone.setIngredients(many);
        await phone.sync();
        expect(server.pushes).toBe(3);
        expect(server.records.size).toBe(many.length);
    });

    it('keeps an edit saved while the sync waited for the network', async () => {
        phone.setIngredients([{ id: 1, name: 'Oats' }]);
        await phone.sync();
        await pc.sync();
        pc.setIngredients([{ id: 1, name: 'Oats' }, { id: 2, name: 'Rice' }]);
        await pc.sync();
        const deps = phone.deps({
            pull: async since => {
                // The user saves a profile while the pull is under way.
                phone.entries[PROFILE] = '{"name":"Typed meanwhile"}';
                return server.pull(since);
            },
        });
        await runSync(deps);
        expect(phone.entries[PROFILE]).toBe('{"name":"Typed meanwhile"}');
        expect(phone.ingredients().map(item => item.name)).toEqual(['Oats', 'Rice']);
        expect(await noticeLocalChanges(phone.deps())).toBe(1);
    });

    it('carries a day\'s snack slots and their order to the other device (#355)', async () => {
        const slotsKey = '@fit_fuel_dynamic_slots_2026-12-22';
        phone.entries[slotsKey] = '["breakfast","snack1","lunch","dinner"]';
        await phone.sync();
        await pc.sync();
        expect(pc.entries[slotsKey]).toBe('["breakfast","snack1","lunch","dinner"]');
        // Another day changed on the PC leaves this one alone.
        pc.entries['@fit_fuel_dynamic_slots_2026-12-23'] = '["breakfast","lunch","dinner","snack1"]';
        pc.clock += 1000;
        await pc.sync();
        await phone.sync();
        expect(phone.entries).toEqual(pc.entries);
    });

    it('starts over with another account after signing in with it', async () => {
        phone.setIngredients([{ id: 1, name: 'Oats' }]);
        await phone.sync();
        server.user = 'friend@example.org';
        const outcome = await phone.sync();
        // The friend's account is empty: it receives this device's data.
        expect(outcome).toEqual(expect.objectContaining({ status: 'synced', user: 'friend@example.org' }));
        expect([...server.records.keys()].filter(id => id.startsWith('friend@'))).toHaveLength(1);
    });

    it('fails without touching anything when the device data cannot be read', async () => {
        expect(await runSync(phone.deps({ readEntries: async () => null }))).toEqual({ status: 'failed' });
    });
});

describe('noticeLocalChanges', () => {
    it('counts changes and forgets one undone again', async () => {
        phone.setIngredients([{ id: 1, name: 'Oats' }]);
        await phone.sync();
        phone.setIngredients([{ id: 1, name: 'Oats!' }]);
        expect(await noticeLocalChanges(phone.deps())).toBe(1);
        phone.setIngredients([{ id: 1, name: 'Oats' }]);
        expect(await noticeLocalChanges(phone.deps())).toBe(0);
    });
});


// A day is one record for all its cards, so two changes of it are merged (ADR 0081).
describe('a day changed on both sides', () => {
    const DAILY = '@fit_fuel_daily_data';
    const DAY = '2026-12-30';
    const dayOn = (device: FakeDevice): unknown => JSON.parse(device.entries[DAILY] ?? '{}')[DAY];
    const setDay = (device: FakeDevice, day: unknown): void => { device.entries[DAILY] = JSON.stringify({ [DAY]: day }); };
    // Claude, or another device, writes straight to the account.
    const writeToAccount = (day: unknown, updatedAt: number): Promise<unknown> => server.push([{ key: DAILY, part: DAY, value: JSON.stringify(day), updatedAt }]);
    const inAccount = (): unknown => JSON.parse(server.records.get(`${server.user}|${DAILY}|${DAY}`)?.value ?? 'null');

    beforeEach(async () => {
        setDay(phone, { waterGlasses: 3 });
        await phone.sync();
    });

    it.each([['older', -500], ['newer', 5000]])('keeps the phone\'s glass and the account\'s %s entry', async (_name, offset) => {
        setDay(phone, { waterGlasses: 4 });
        phone.clock += 1000;
        await noticeLocalChanges(phone.deps());
        await writeToAccount({ waterGlasses: 3, stressLevel: 5 }, phone.clock + offset);
        expect(await phone.sync()).toMatchObject({ status: 'synced', changedLocally: true });
        expect(dayOn(phone)).toEqual({ waterGlasses: 4, stressLevel: 5 });
        expect(inAccount()).toEqual({ waterGlasses: 4, stressLevel: 5 });
        expect(phone.state.pending).toEqual({});
        // Nothing is counted again by the next runs.
        await phone.sync();
        await phone.sync();
        expect(dayOn(phone)).toEqual({ waterGlasses: 4, stressLevel: 5 });
    });

    it('keeps both when the account changes between the pull and the push', async () => {
        setDay(phone, { waterGlasses: 4 });
        phone.clock += 1000;
        await runSync(phone.deps({
            push: async records => {
                if (server.pushes === 1) await writeToAccount({ waterGlasses: 5 }, phone.clock + 5000);
                return server.push(records);
            },
        }));
        expect(dayOn(phone)).toEqual({ waterGlasses: 6 });
        await phone.sync();
        expect(inAccount()).toEqual({ waterGlasses: 6 });
        expect(dayOn(phone)).toEqual({ waterGlasses: 6 });
    });

    it('keeps a glass noted while the sync waited for the network', async () => {
        await writeToAccount({ waterGlasses: 3, stressLevel: 5 }, phone.clock + 100);
        phone.clock += 1000;
        await runSync(phone.deps({
            pull: async since => {
                setDay(phone, { waterGlasses: 4 });
                return server.pull(since);
            },
        }));
        expect(dayOn(phone)).toEqual({ waterGlasses: 4, stressLevel: 5 });
        await phone.sync();
        expect(inAccount()).toEqual({ waterGlasses: 4, stressLevel: 5 });
    });
});
