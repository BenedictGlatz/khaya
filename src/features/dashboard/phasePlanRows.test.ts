import { addDays, toLocalISODate } from '@core/utils/dates';
import { phasePlanRows } from './phasePlanRows';
import type { PhasePlanInput } from './phasePlanRows';

const TODAY = new Date(2027, 0, 2);
const END = new Date(2027, 0, 20);
const BASIS = { tdee: 2800, weight: 95.6, phasePercents: { bulk: 10, cut: -15, maintenance: 3.5 }, manualOffset: 0 };
const input = (changes: Partial<PhasePlanInput> = {}): PhasePlanInput => ({
    phase: 'maintenance', range: { start: new Date(2026, 10, 1), end: END }, running: null, basis: BASIS, today: TODAY,
    planned: [{ phase: 'cut', weeks: 12, goal: { kind: 'weight', weight: 89 } }, { phase: 'bulk', weeks: 16 }],
    line: [
        { date: '2027-01-02', weight: 95.5, phaseEnd: false }, { date: '2027-01-20', weight: 95, phaseEnd: true },
        { date: '2027-04-14', weight: 89, phaseEnd: true }, { date: '2027-08-04', weight: 92, phaseEnd: true },
    ],
    ...changes,
});

describe('phasePlanRows', () => {
    it('lines the phases up, each starting at the weight the one before ends with', () => {
        const rows = phasePlanRows(input());
        expect(rows.map(row => [row.index, row.phase, toLocalISODate(row.end), row.startWeight, row.endWeight])).toEqual([
            [null, 'maintenance', '2027-01-20', 95.6, 95], [0, 'cut', '2027-04-14', 95, 89], [1, 'bulk', '2027-08-04', 89, 92],
        ]);
        expect(rows.map(row => row.days)).toEqual([18, 84, 112]);
    });

    it('gives each its calories, by its goal or the general percentage', () => {
        // 6 kg in 12 weeks are 550 kcal a day.
        expect(phasePlanRows(input()).map(row => row.calories)).toEqual([2898, 2250, 3080]);
    });

    it('counts the goal of the running phase from the day it was set', () => {
        const running = { phase: 'cut', goal: { kind: 'weight', weight: 89 }, from: { date: '2026-12-23', weight: 93 } } as const;
        const [row] = phasePlanRows(input({ phase: 'cut', running, planned: [] }));
        // 4 kg in 28 days.
        expect(row).toMatchObject({ goal: running.goal, calories: 1700 });
    });

    it('starts the plan today after a phase that is over, and knows nothing without a weight', () => {
        const over = phasePlanRows(input({ range: { start: END, end: addDays(TODAY, -5) } }));
        expect(over[1]?.startWeight).toBe(95.5);
        const unknown = phasePlanRows(input({ line: [], basis: { ...BASIS, tdee: 0, weight: null } }));
        expect(unknown.map(row => [row.startWeight, row.calories])).toEqual([[null, null], [null, null], [null, null]]);
    });
});
