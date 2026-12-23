import { datePlannedPhases } from './plannedPhases';
import { forecastWeight, phasePaces, weightPlanLine } from './weightForecast';
import type { ForecastInput, PaceOf, PlanLineInput } from './weightForecast';
import type { UserProfile } from '@core/storage/types';

const TODAY = new Date(2026, 11, 22);
const PACES = { cut: -0.7, bulk: 0.35, maintenance: 0 };
const paceOf: PaceOf = phase => PACES[phase];

const forecast = (changes: Partial<ForecastInput> = {}) => forecastWeight({
    from: { date: '2026-12-22', weight: 80 }, today: TODAY, phase: 'cut', phaseEnd: new Date(2027, 0, 5), planned: [], paceOf, days: 365, ...changes,
});

describe('forecastWeight', () => {
    it('follows the phase to its last day, a point a week', () => {
        const points = forecast();
        expect(points.map(point => point.date)).toEqual(['2026-12-22', '2026-12-29', '2027-01-05']);
        expect(points[2]).toMatchObject({ phaseEnd: true });
        expect(points[2]?.weight).toBeCloseTo(78.6);
    });

    it('goes on through the planned phases at their own pace', () => {
        const planned = datePlannedPhases([{ phase: 'maintenance', weeks: 1 }, { phase: 'bulk', weeks: 2 }], new Date(2027, 0, 5), TODAY);
        const ends = forecast({ planned }).filter(point => point.phaseEnd);
        expect(ends.map(point => point.date)).toEqual(['2027-01-05', '2027-01-12', '2027-01-26']);
        expect(ends.map(point => Number(point.weight.toFixed(1)))).toEqual([78.6, 78.6, 79.3]);
    });

    it('loses nothing on refeed days (#446)', () => {
        const points = forecast({ refeedDays: ['2026-12-26', '2026-12-27'] });
        expect(points[2]?.weight).toBeCloseTo(78.8);
    });

    it('stops at the horizon', () => {
        const points = forecast({ days: 10 });
        expect(points[points.length - 1]).toMatchObject({ date: '2027-01-01', phaseEnd: false });
    });

    it('draws an overrun phase for twelve weeks, or starts the plan', () => {
        const over = { phaseEnd: new Date(2026, 10, 1) };
        expect(forecast(over).at(-1)?.date).toBe('2027-03-16');
        const planned = datePlannedPhases([{ phase: 'bulk', weeks: 1 }], over.phaseEnd, TODAY);
        expect(forecast({ ...over, planned }).at(-1)?.weight).toBeGreaterThan(80);
    });

    it('is empty without a pace', () => {
        expect(forecast({ paceOf: () => null })).toEqual([]);
    });
});

describe('weightPlanLine (#398)', () => {
    // A cut of 0.7 kg a week since 1 December, weighed every day right on the plan: 0.1 kg a day.
    const dayOf = (day: number): string => `2026-12-${String(day).padStart(2, '0')}`;
    const weighIns = Array.from({ length: 22 }, (_, index) => ({ date: dayOf(index + 1), weight: 82 - index * 0.1 }));
    const line = (changes: Partial<PlanLineInput> = {}) => weightPlanLine({
        weighIns, phaseStart: new Date(2026, 11, 1), chartStart: dayOf(1), today: TODAY, phase: 'cut',
        phaseEnd: new Date(2027, 0, 5), planned: [], paceOf, days: 14, ...changes,
    });

    it('runs from the start of the phase through today to the horizon', () => {
        const points = line();
        expect(points.map(point => point.date)).toEqual([dayOf(1), dayOf(22), dayOf(29), '2027-01-05']);
        expect(points.map(point => Number(point.weight.toFixed(1)))).toEqual([82, 79.9, 79.2, 78.5]);
    });

    it('hardly moves for a day two kilos off', () => {
        const heavy = weighIns.map(entry => (entry.date === dayOf(22) ? { ...entry, weight: entry.weight + 2 } : entry));
        expect(Math.abs((line({ weighIns: heavy })[1]?.weight ?? 0) - 79.9)).toBeLessThan(0.05);
    });

    it('starts with the chart in a longer phase, or without a stored start', () => {
        expect(line({ chartStart: dayOf(10) })[0]).toMatchObject({ date: dayOf(10), weight: expect.closeTo(81.1) });
        // Without a stored start it runs through the whole chart.
        expect(line({ phaseStart: null, chartStart: dayOf(3) })[0]?.date).toBe(dayOf(3));
    });

    it('is one straight line at the pace of the phase, also before it (#419)', () => {
        // A bulk since three days, after weeks of losing weight: the line rises from the first day on.
        const falling = weighIns.map(entry => ({ ...entry, weight: entry.weight - 2 }));
        const points = line({ phase: 'bulk', phaseStart: new Date(2026, 11, 19), weighIns: falling });
        expect(points[0]?.date).toBe(dayOf(1));
        const [first, todayPoint, nextWeek] = points;
        expect((todayPoint?.weight ?? 0) - (first?.weight ?? 0)).toBeCloseTo(0.35 * 3);
        expect((nextWeek?.weight ?? 0) - (todayPoint?.weight ?? 0)).toBeCloseTo(0.35);
    });

    it('reaches back a month in the year, or to the start of a longer phase (#419)', () => {
        const year = { chartStart: '2026-01-10' };
        expect(line({ ...year, phaseStart: new Date(2026, 11, 19) })[0]?.date).toBe('2026-11-21');
        expect(line({ ...year, phaseStart: new Date(2026, 8, 1) })[0]?.date).toBe('2026-09-01');
    });

    it('leans on the latest weigh-ins before a phase that has just begun', () => {
        const flat = [18, 19, 20, 21].map(day => ({ date: dayOf(day), weight: 80 }));
        const points = line({ phaseStart: TODAY, weighIns: [...flat, { date: dayOf(22), weight: 82 }] });
        expect(points.find(point => point.date === dayOf(22))).toMatchObject({ weight: 80 });
    });

    it('is empty without weigh-ins or a pace', () => {
        expect(line({ weighIns: [] })).toEqual([]);
        expect(line({ paceOf: () => null })).toEqual([]);
    });
});

describe('weightPlanLine with refeed days (#446)', () => {
    it('expects no loss on them in the past either', () => {
        // 0.1 kg a day over ten days, of which two were refeed days.
        const weighIns = [{ date: '2026-12-12', weight: 80.8 }];
        const points = weightPlanLine({
            weighIns, chartStart: '2026-12-12', today: TODAY, phase: 'cut', planned: [], days: 14, paceOf,
            phaseStart: new Date(2026, 11, 12), phaseEnd: new Date(2027, 0, 5), refeedDays: ['2026-12-19', '2026-12-20'],
        });
        expect(points[0]?.weight).toBeCloseTo(80.8);
        expect(points[1]?.weight).toBeCloseTo(80);
    });
});

describe('phasePaces', () => {
    const profile = (settings: object): UserProfile => ({
        name: 'Sam', weight: 80, height: 180, gender: 'M', birthday: '1990-01-01',
        activities: { sleep: 8, sitLie: 0, sit: 9, sitWalk: 3, walkStand: 2, stressful: 2 }, settings,
    } as unknown as UserProfile);

    it('uses the pace set for the phase while the smart target is on', () => {
        const pace = phasePaces(profile({ smartTracker: { mode: 'auto' } }), 80, null);
        expect(pace('cut', 80)).toBeCloseTo(-0.4);
    });

    it('is no faster than the least kcal allow', () => {
        const fast = { smartTracker: { mode: 'auto', rates: { cut: { value: -1.5, unit: 'kg' } } } };
        const small = phasePaces({ ...profile(fast), weight: 50, height: 155 }, 50, null)('cut', 50);
        expect(small).toBeGreaterThan(-1.5);
        expect(small).toBeLessThan(0);
    });

    it('follows the calorie target while it is off, and is unknown without a profile', () => {
        const pace = phasePaces(profile({}), 80, null);
        expect(pace('cut', 80)).toBeLessThan(0);
        expect(pace('bulk', 80)).toBeGreaterThan(0);
        expect(phasePaces(null, null, null)('cut', 80)).toBeNull();
    });
});
