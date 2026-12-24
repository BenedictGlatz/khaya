import AsyncStorage from '@react-native-async-storage/async-storage';
import { applyDataEntries, exportAllData, keepDayTargets, keepEatenMeals } from '@core/storage';
import { SYNC_CHECK_INTERVAL_MS, SYNC_PULL_INTERVAL_MS } from '@core/constants';
import { getSyncSnapshot, onSyncedDataChange, replaceDeviceDataWithAccount, startCloudSync, syncNow } from './cloudSync.web';

const ME = 'me@example.org';
const PROFILE = '@fit_fuel_user_profile';

// The server's answers: a pull with these records, a push that keeps everything.
let accountRecords: Array<{ key: string; part: string; value: string | null; updatedAt: number }> = [];
const serverAnswer = (body: unknown): Response => ({ status: 200, ok: true, type: 'basic', json: async () => body }) as unknown as Response;

beforeEach(async () => {
    await AsyncStorage.clear();
    accountRecords = [];
    jest.mocked(exportAllData).mockResolvedValue({ platform: 'web', entries: {} });
    jest.mocked(applyDataEntries).mockClear();
    globalThis.fetch = jest.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
        if (init?.method === 'POST') return serverAnswer({ user: ME, rejected: [] });
        const since = Number(String(url).split('since=')[1]);
        const records = since === 0 ? accountRecords : [];
        return serverAnswer({ user: ME, records, cursor: records.length, more: false });
    }) as unknown as typeof fetch;
});

describe('cloud sync (web)', () => {
    it('syncs and reports it', async () => {
        jest.mocked(exportAllData).mockResolvedValue({ platform: 'web', entries: { [PROFILE]: '{"name":"Me"}' } });
        await syncNow();
        expect(getSyncSnapshot()).toEqual(expect.objectContaining({ status: 'synced', pendingChanges: 0, user: ME }));
        expect(getSyncSnapshot().lastSyncAt).not.toBeNull();
    });

    it('goes through the eaten meals only after a sync, and again only when data came in (ADR 0055)', async () => {
        jest.mocked(keepEatenMeals).mockClear();
        jest.mocked(keepDayTargets).mockClear();
        const online = globalThis.fetch;
        globalThis.fetch = jest.fn(async () => { throw new TypeError('Failed to fetch'); }) as unknown as typeof fetch;
        await syncNow();
        expect(keepEatenMeals).not.toHaveBeenCalled();
        expect(keepDayTargets).not.toHaveBeenCalled();

        globalThis.fetch = online;
        accountRecords = [{ key: PROFILE, part: '', value: '{"name":"Me"}', updatedAt: 1 }];
        await syncNow();
        expect(keepEatenMeals).toHaveBeenCalledTimes(1);
        await syncNow();
        expect(keepEatenMeals).toHaveBeenCalledTimes(1);
        // The day's targets may have changed, so they are looked at each time (ADR 0058).
        expect(keepDayTargets).toHaveBeenCalledTimes(2);
    });

    it('waits for the user before the account replaces this device\'s data, then tells the screens', async () => {
        jest.mocked(exportAllData).mockResolvedValue({ platform: 'web', entries: { [PROFILE]: '{"name":"On this device"}' } });
        accountRecords = [{ key: PROFILE, part: '', value: '{"name":"In the account"}', updatedAt: 1 }];
        const changes: unknown[] = [];
        const stop = onSyncedDataChange(change => changes.push(change));

        await syncNow();
        expect(getSyncSnapshot().status).toBe('needs-decision');
        expect(applyDataEntries).not.toHaveBeenCalled();

        await replaceDeviceDataWithAccount();
        expect(applyDataEntries).toHaveBeenCalledWith({ [PROFILE]: '{"name":"In the account"}' });
        expect(changes).toEqual([{ replaced: true }]);
        stop();
    });

    it('reports being offline', async () => {
        globalThis.fetch = jest.fn(async () => { throw new TypeError('Failed to fetch'); }) as unknown as typeof fetch;
        await syncNow();
        expect(getSyncSnapshot().status).toBe('offline');
    });

    it('starts with a sync and stops listening again', async () => {
        // The React Native test setup has a window without events; the browser has them.
        const addListener = jest.fn();
        const removeListener = jest.fn();
        Object.assign(window, { addEventListener: addListener, removeEventListener: removeListener });
        const stop = startCloudSync();
        expect(addListener).toHaveBeenCalledWith('online', expect.any(Function));
        await syncNow();
        expect(globalThis.fetch).toHaveBeenCalled();
        stop();
        expect(removeListener).toHaveBeenCalledWith('online', expect.any(Function));
    });

    it('pulls again on its own after a while, even with nothing to send', async () => {
        jest.useFakeTimers();
        Object.assign(window, { addEventListener: jest.fn(), removeEventListener: jest.fn() });
        const pulls = (): number => jest.mocked(globalThis.fetch).mock.calls
            .filter(([, init]) => (init as RequestInit | undefined)?.method !== 'POST').length;
        const stop = startCloudSync();
        await syncNow();
        const pullsAfterStart = pulls();

        // A look for local changes finds none, and the last pull is recent.
        await jest.advanceTimersByTimeAsync(SYNC_CHECK_INTERVAL_MS);
        expect(pulls()).toBe(pullsAfterStart);

        // Half a minute on, it pulls.
        await jest.advanceTimersByTimeAsync(SYNC_PULL_INTERVAL_MS);
        expect(pulls()).toBeGreaterThan(pullsAfterStart);
        stop();
        jest.useRealTimers();
    });
});
