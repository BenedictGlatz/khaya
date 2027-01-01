/**
 * @jest-environment jsdom
 */
import { loadWeightDeletions, loadWeightHistory, saveHealthHeart, saveHealthSleep, saveHealthSteps, saveWeightEntry } from '@core/storage';
import { getSyncSnapshot, subscribeSync } from '@core/sync';
import type { SyncSnapshot, SyncStatus } from '@core/sync';
import { createImportKey, importHealthHeart, importHealthSleep, importHealthSteps, importHealthWeights } from './healthImport.web';

jest.mock('@core/sync', () => ({ getSyncSnapshot: jest.fn(), subscribeSync: jest.fn(() => jest.fn()) }));

const syncIs = (status: SyncStatus): void => {
    const snapshot: SyncSnapshot = { status, pendingChanges: 0, lastSyncAt: null, user: null };
    jest.mocked(getSyncSnapshot).mockReturnValue(snapshot);
};

const respond = (status: number, body: unknown): Response =>
    ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response;

describe('healthImport (web)', () => {
    const fetchMock = jest.fn();

    beforeEach(() => {
        fetchMock.mockReset();
        global.fetch = fetchMock;
        jest.mocked(loadWeightHistory).mockResolvedValue({});
        jest.mocked(loadWeightDeletions).mockResolvedValue({});
        jest.mocked(saveWeightEntry).mockResolvedValue(true);
        jest.mocked(saveWeightEntry).mockClear();
    });

    it('adds new weigh-ins to the weight history', async () => {
        const measuredAt = new Date(2026, 11, 13, 7).toISOString();
        fetchMock.mockResolvedValue(respond(200, { weights: [{ kg: 80.4, measuredAt }, { bogus: true }] }));
        expect(await importHealthWeights()).toBe(1);
        // Without a body fat from the scale the day keeps its own.
        expect(saveWeightEntry).toHaveBeenCalledWith('2026-12-13', 80.4, 'health', undefined);
    });

    it('saves the body fat the scale measured with a weigh-in (#319)', async () => {
        const measuredAt = new Date(2026, 11, 13, 7).toISOString();
        fetchMock.mockResolvedValue(respond(200, { weights: [{ kg: 80.4, measuredAt, bodyFat: 18.5 }] }));
        expect(await importHealthWeights()).toBe(1);
        expect(saveWeightEntry).toHaveBeenCalledWith('2026-12-13', 80.4, 'health', { percent: 18.5, source: 'health' });
    });

    it('adds nothing offline, signed out or before the setup', async () => {
        fetchMock.mockRejectedValueOnce(new TypeError('offline'));
        expect(await importHealthWeights()).toBe(0);
        fetchMock.mockResolvedValueOnce(respond(503, { error: 'not-configured' }));
        expect(await importHealthWeights()).toBe(0);
        expect(saveWeightEntry).not.toHaveBeenCalled();
    });

    it('takes over the days\' steps, skipping nonsense (#546)', async () => {
        syncIs('synced');
        jest.mocked(saveHealthSteps).mockResolvedValue(1);
        const day = { date: '2026-12-28', steps: 5200 };
        fetchMock.mockResolvedValue(respond(200, { days: [day, { date: '2026-12-27' }, null] }));
        expect(await importHealthSteps()).toBe(1);
        expect(saveHealthSteps).toHaveBeenCalledWith([day]);
    });

    it('takes over the nights, skipping nonsense (#530)', async () => {
        syncIs('synced');
        jest.mocked(saveHealthSleep).mockResolvedValue(1);
        const night = { date: '2026-12-28', asleep: '23:10', awake: '06:50', minutes: 431 };
        fetchMock.mockResolvedValue(respond(200, { nights: [night, { date: '2026-12-27', asleep: '23:10' }, null] }));
        expect(await importHealthSleep()).toBe(1);
        expect(fetchMock).toHaveBeenLastCalledWith('/api/imported-sleep', expect.anything());
        expect(saveHealthSleep).toHaveBeenCalledWith([night]);
    });

    it('takes over the heart, skipping nonsense (#556)', async () => {
        syncIs('synced');
        jest.mocked(saveHealthHeart).mockResolvedValue(1);
        const day = { date: '2026-12-28', pulse: 56, cardio: 44 };
        fetchMock.mockResolvedValue(respond(200, { days: [day, { pulse: 56 }, null] }));
        expect(await importHealthHeart()).toBe(1);
        expect(fetchMock).toHaveBeenLastCalledWith('/api/imported-heart', expect.anything());
        expect(saveHealthHeart).toHaveBeenCalledWith([day]);
    });

    it('waits for the sync under way, so the day\'s other data is up to date first', async () => {
        syncIs('syncing');
        fetchMock.mockResolvedValue(respond(200, { days: [] }));
        const importing = importHealthSteps();
        await Promise.resolve();
        expect(fetchMock).not.toHaveBeenCalled();
        syncIs('synced');
        jest.mocked(subscribeSync).mock.lastCall?.[0]();
        expect(await importing).toBe(0);
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('leaves the steps alone offline, signed out and after a failed sync', async () => {
        jest.mocked(saveHealthSteps).mockClear();
        syncIs('offline');
        expect(await importHealthSteps()).toBe(0);
        expect(fetchMock).not.toHaveBeenCalled();
        syncIs('synced');
        fetchMock.mockRejectedValueOnce(new TypeError('offline'));
        expect(await importHealthSteps()).toBe(0);
        fetchMock.mockResolvedValueOnce(respond(401, {}));
        expect(await importHealthSteps()).toBe(0);
        expect(saveHealthSteps).not.toHaveBeenCalled();
    });

    it('creates an import key, and says why when it cannot', async () => {
        fetchMock.mockResolvedValueOnce(respond(201, { key: 'abc' }));
        expect(await createImportKey()).toEqual({ key: 'abc' });
        fetchMock.mockResolvedValueOnce(respond(503, {}));
        expect(await createImportKey()).toEqual({ error: 'not-configured' });
        fetchMock.mockResolvedValueOnce(respond(401, {}));
        expect(await createImportKey()).toEqual({ error: 'failed' });
    });
});
