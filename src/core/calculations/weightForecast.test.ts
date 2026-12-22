import { datePlannedPhases } from './plannedPhases';
import { forecastWeight, phasePaces } from './weightForecast';
import type { ForecastInput, PaceOf } from './weightForecast';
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
