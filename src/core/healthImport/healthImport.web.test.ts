/**
 * @jest-environment jsdom
 */
import { loadWeightDeletions, loadWeightHistory, saveWeightEntry } from '@core/storage';
import { createImportKey, importHealthWeights } from './healthImport.web';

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

    it('creates an import key, and says why when it cannot', async () => {
        fetchMock.mockResolvedValueOnce(respond(201, { key: 'abc' }));
        expect(await createImportKey()).toEqual({ key: 'abc' });
        fetchMock.mockResolvedValueOnce(respond(503, {}));
        expect(await createImportKey()).toEqual({ error: 'not-configured' });
        fetchMock.mockResolvedValueOnce(respond(401, {}));
        expect(await createImportKey()).toEqual({ error: 'failed' });
    });
});
