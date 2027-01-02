import type { WeightHistory } from '@core/storage/types';
import type { ForecastPoint, PhaseSpan } from '@core/calculations';
import { latestEntry, latestWeight, monthKeyOf, phasesDaysAhead, planOutcome, shortDate, toChartPoints } from './weightChartData';

const record = (weight: number) => ({ weight, timestamp: '2026-01-01T08:00:00.000Z' });

describe('toChartPoints', () => {
    const today = new Date(2026, 11, 13);
    const history: WeightHistory = {
        '2026-12-10': record(80),
        '2026-11-01': record(82),
        '2026-11-20': record(81),
        '2026-12-01': record(80.5),
        '2025-06-15': record(85),
    };

    it('shows the last 30 days in the month view, oldest first', () => {
        expect(toChartPoints(history, 'month', today).map(point => point.date))
            .toEqual(['2026-11-20', '2026-12-01', '2026-12-10']);
    });

    it('shows the last weigh-in of each month in the year view', () => {
        expect(toChartPoints(history, 'year', today).map(point => point.date))
            .toEqual(['2025-06-15', '2026-11-20', '2026-12-10']);
    });

    it('keeps at most twelve months', () => {
        const longHistory: WeightHistory = {};
        for (let month = 1; month <= 12; month += 1) {
            longHistory[`2025-${String(month).padStart(2, '0')}-01`] = record(80);
            longHistory[`2026-${String(month).padStart(2, '0')}-01`] = record(80);
        }
        const points = toChartPoints(longHistory, 'year', today);
        expect(points).toHaveLength(12);
        expect(points[0]?.date).toBe('2026-01-01');
    });
});

describe('the phases', () => {
    const today = new Date(2026, 11, 13);
    const spans: PhaseSpan[] = [{ phase: 'maintenance', start: null, end: '2026-12-31' }, { phase: 'cut', start: '2027-01-01', end: '2027-03-25' }];

    it('reach to the end of the last one, or twelve weeks for one that goes on', () => {
        expect(phasesDaysAhead(spans, today)).toBe(102);
        expect(phasesDaysAhead([{ phase: 'cut', start: null, end: null }], today)).toBe(84);
        expect(phasesDaysAhead([{ phase: 'cut', start: null, end: '2026-12-13' }], today)).toBe(0);
    });

    it('show a little of what was, by how far they reach ahead', () => {
        const history: WeightHistory = {};
        for (let day = 1; day <= 30; day += 1) history[`2026-11-${String(day).padStart(2, '0')}`] = record(80);
        // Two weeks at least, a seventh or so of what lies ahead, two months at most.
        expect(toChartPoints(history, 'phases', today, 10)[0]?.date).toBe('2026-11-29');
        expect(toChartPoints(history, 'phases', today, 200)[0]?.date).toBe('2026-11-13');
        expect(toChartPoints({ '2026-10-14': record(80), '2026-10-13': record(80) }, 'phases', today, 2000)).toHaveLength(1);
    });

    const plan: ForecastPoint[] = [
        { date: '2026-12-13', weight: 95, phaseEnd: false }, { date: '2026-12-31', weight: 95.2, phaseEnd: true }, { date: '2027-03-25', weight: 89, phaseEnd: true },
    ];

    it('say the weight after the next cut or bulk', () => {
        expect(planOutcome(plan, spans)).toEqual({ kind: 'afterPhase', phase: 'cut', weight: 89 });
    });

    it('say the weight at the end of the line without one, and nothing without a plan', () => {
        expect(planOutcome(plan, [])).toEqual({ kind: 'onDay', date: '2027-03-25', weight: 89 });
        expect(planOutcome(plan, [{ phase: 'cut', start: null, end: null }])).toMatchObject({ kind: 'onDay' });
        expect(planOutcome([], spans)).toBeNull();
    });
});

describe('latestEntry and latestWeight', () => {
    it('take the newest weigh-in, and are null without one', () => {
        const history = { '2026-12-10': record(79.9), '2026-12-01': record(80.3) };
        expect(latestEntry(history)).toEqual({ date: '2026-12-10', weight: 79.9 });
        expect(latestWeight(history)).toBe(79.9);
        expect(latestWeight({})).toBeNull();
    });
});

describe('shortDate', () => {
    it('is the day and the month', () => {
        expect(shortDate('2027-01-20')).toBe('20.01.');
    });
});

describe('monthKeyOf', () => {
    it('names the month of a date', () => {
        expect(monthKeyOf('2026-03-31')).toBe('mar');
        expect(monthKeyOf('2026-12-01')).toBe('dec');
    });
});
