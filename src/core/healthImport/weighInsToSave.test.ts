import { weighInsToSave } from './weighInsToSave';
import type { WeightHistory } from '@core/storage/types';
import { toLocalISODate } from '@core/utils/dates';

// Local times, so the expected calendar day holds in any time zone the tests run in.
const at = (year: number, month: number, day: number, hour: number): string =>
    new Date(year, month - 1, day, hour).toISOString();

describe('weighInsToSave', () => {
    it('does not bring back a weigh-in deleted after it was measured, but takes a later one', () => {
        const imported = [
            { kg: 81, measuredAt: at(2026, 12, 12, 7) },
            { kg: 80, measuredAt: at(2026, 12, 13, 7) },
        ];
        const deletions = { '2026-12-12': at(2026, 12, 12, 9), '2026-12-13': at(2026, 12, 13, 6) };
        expect(weighInsToSave(imported, {}, deletions)).toEqual([{ date: '2026-12-13', weight: 80 }]);
    });

    it('takes the latest measurement of each day, oldest day first', () => {
        const imported = [
            { kg: 81, measuredAt: at(2026, 12, 13, 7) },
            { kg: 80.5, measuredAt: at(2026, 12, 13, 21) },
            { kg: 82, measuredAt: at(2026, 12, 12, 7) },
        ];
        expect(weighInsToSave(imported, {})).toEqual([
            { date: '2026-12-12', weight: 82 },
            { date: '2026-12-13', weight: 80.5 },
        ]);
    });

    it('keeps a weight saved after the measurement, and replaces an older one', () => {
        const history: WeightHistory = {
            '2026-12-12': { weight: 79, timestamp: at(2026, 12, 12, 9) },
            '2026-12-13': { weight: 79, timestamp: at(2026, 12, 13, 6) },
        };
        const imported = [
            { kg: 82, measuredAt: at(2026, 12, 12, 7) },
            { kg: 81, measuredAt: at(2026, 12, 13, 7) },
        ];
        expect(weighInsToSave(imported, history)).toEqual([{ date: '2026-12-13', weight: 81 }]);
    });

    it('takes along the body fat measured with a weigh-in (#319)', () => {
        expect(weighInsToSave([{ kg: 80, measuredAt: at(2026, 1, 2, 7), bodyFat: 18.5 }], {}))
            .toEqual([{ date: '2026-01-02', weight: 80, bodyFat: 18.5 }]);
    });

    it('skips a measurement without a readable time', () => {
        expect(weighInsToSave([{ kg: 80, measuredAt: 'soon' }], {})).toEqual([]);
        expect(toLocalISODate(new Date(at(2026, 1, 2, 0)))).toBe('2026-01-02');
    });
});
