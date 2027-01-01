import { applyDataEntries, exportAllData } from '@core/storage';
import { announceDataChange } from './cloudSync';
import { takeRecords, undoChanges } from './undoChanges';

jest.mock('./cloudSync', () => ({ announceDataChange: jest.fn(), syncNow: jest.fn(async () => undefined) }));
jest.mock('@core/storage', () => ({ exportAllData: jest.fn(), applyDataEntries: jest.fn(async () => true) }));

const DAILY = '@fit_fuel_daily_data';
const WEIGHT = '@fit_fuel_weight_history';
const at = async (daily: Record<string, unknown>, weight: Record<string, unknown> = {}) => {
    jest.mocked(exportAllData).mockResolvedValue({ platform: 'web', entries: { [DAILY]: JSON.stringify(daily), [WEIGHT]: JSON.stringify(weight) } });
    const records = await takeRecords();
    if (!records) throw new Error('No records');
    return records;
};
const written = () => Object.fromEntries(Object.entries(jest.mocked(applyDataEntries).mock.lastCall?.[0] ?? {}).map(([key, text]) => [key, JSON.parse(text ?? 'null') as unknown]));

describe('undoChanges (#559)', () => {
    beforeEach(() => jest.clearAllMocks());

    it('puts back what changed, came and went, and leaves the rest', async () => {
        const before = await at({ mon: { a: 1 }, tue: { a: 1 }, sun: { a: 9 } });
        const after = await at({ mon: { a: 2 }, wed: { a: 1 }, sun: { a: 9 } });
        expect(await undoChanges(before, after)).toBe(true);
        expect(written()).toEqual({ [DAILY]: { mon: { a: 1 }, tue: { a: 1 }, sun: { a: 9 } } });
        expect(announceDataChange).toHaveBeenCalled();
    });

    it('does not touch what was changed once more since, nor a weigh-in that came in meanwhile', async () => {
        const before = await at({ mon: { a: 1 }, tue: { a: 1 } });
        const after = await at({ mon: { a: 2 }, tue: { a: 2 } }, { mon: { weight: 80 } });
        await at({ mon: { a: 3 }, tue: { a: 2 } }, { mon: { weight: 80 } });
        expect(await undoChanges(before, after)).toBe(true);
        expect(written()).toEqual({ [DAILY]: { mon: { a: 3 }, tue: { a: 1 } } });
    });

    it('says so when there is nothing to put back', async () => {
        const same = await at({ mon: { a: 1 } });
        expect(await undoChanges(same, same)).toBe(false);
        expect(applyDataEntries).not.toHaveBeenCalled();
        jest.mocked(exportAllData).mockResolvedValue(null);
        expect(await takeRecords()).toBeNull();
    });
});
