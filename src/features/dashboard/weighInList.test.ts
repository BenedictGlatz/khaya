import { groupWeighInsByMonth } from './weighInList';

describe('groupWeighInsByMonth', () => {
    it('lists the months and their days newest first', () => {
        const history = {
            '2026-11-30': { weight: 98, timestamp: 't1' },
            '2026-12-13': { weight: 95, timestamp: 't2', source: 'manual' as const },
            '2026-12-18': { weight: 95.6, timestamp: 't3', source: 'health' as const },
        };
        expect(groupWeighInsByMonth(history)).toEqual([
            {
                month: '2026-12',
                entries: [
                    { date: '2026-12-18', weight: 95.6, timestamp: 't3', source: 'health' },
                    { date: '2026-12-13', weight: 95, timestamp: 't2', source: 'manual' },
                ],
            },
            { month: '2026-11', entries: [{ date: '2026-11-30', weight: 98, timestamp: 't1' }] },
        ]);
    });

    it('has no months without weigh-ins', () => {
        expect(groupWeighInsByMonth({})).toEqual([]);
    });
});
