import {
    applyTrackerChange,
    convertRate,
    dismissTrackerChange,
    kcalPerDayFor,
    normalizeSmartTracker,
    rateKgPerWeek,
    resetTrackerChange,
    stepRate,
    suggestTrackerChange,
    trackerKcal,
    weightTrend,
} from './smartTracker';
import type { SmartTrackerSettings, TrackerChange, TrackerInput } from './smartTracker';
import type { WeightHistory } from '@core/storage/types';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';

const TODAY = '2026-12-20';

// A weigh-in every other day for three weeks, moving `kgPerWeek` from 80 kg.
const historyMoving = (kgPerWeek: number): WeightHistory => {
    const history: WeightHistory = {};
    for (let back = 20; back >= 0; back -= 2) {
        const date = toLocalISODate(addDays(fromLocalISODate(TODAY), -back));
        history[date] = { weight: 80 + (kgPerWeek * (20 - back)) / 7, timestamp: `${date}T07:00:00.000Z` };
    }
    return history;
};

const tracker = (changes: Partial<SmartTrackerSettings> = {}): SmartTrackerSettings =>
    ({ ...normalizeSmartTracker({ mode: 'confirm' }), ...changes });

const input = (changes: Partial<TrackerInput> = {}): TrackerInput => ({
    tracker: tracker(),
    phase: 'cut',
    history: historyMoving(-0.2),
    stress: {},
    today: TODAY,
    weightKg: 80,
    ...changes,
});

describe('normalizeSmartTracker', () => {
    it('is off with the default paces when nothing is stored', () => {
        expect(normalizeSmartTracker(null)).toEqual({
            mode: 'off',
            rates: { cut: { value: -0.5, unit: 'percent' }, bulk: { value: 0.25, unit: 'percent' }, maintenance: { value: 0.05, unit: 'percent' } },
            adjustment: null,
            dismissedOn: null,
            unseenChange: null,
        });
    });

    it('keeps paces within their phase\'s limits, and drops a broken adjustment', () => {
        const stored = normalizeSmartTracker({ mode: 'auto', rates: { cut: { value: 0.4, unit: 'kg' } }, adjustment: { phase: 'cut', kcal: 'x' } });
        expect(stored.rates.cut).toEqual({ value: 0, unit: 'kg' });
        expect(stored.adjustment).toBeNull();
    });
});

describe('paces', () => {
    it('converts between % and kg per week and names the kcal a day', () => {
        expect(rateKgPerWeek({ value: -0.5, unit: 'percent' }, 80)).toBe(-0.4);
        expect(convertRate('cut', { value: -0.5, unit: 'percent' }, 'kg', 80)).toEqual({ value: -0.4, unit: 'kg' });
        expect(convertRate('cut', { value: -0.4, unit: 'kg' }, 'percent', 80)).toEqual({ value: -0.5, unit: 'percent' });
        expect(kcalPerDayFor(-0.5)).toBe(-550);
    });

    it('steps by 0.05 within the limits', () => {
        expect(stepRate('cut', { value: -0.5, unit: 'percent' }, -1)).toEqual({ value: -0.55, unit: 'percent' });
        expect(stepRate('cut', { value: 0, unit: 'kg' }, 1)).toEqual({ value: 0, unit: 'kg' });
    });
});

describe('trackerKcal', () => {
    it('adds the adjustment only while on and in its phase', () => {
        const adjustment = { phase: 'cut' as const, kcal: -150, changedOn: TODAY };
        expect(trackerKcal(tracker({ adjustment }), 'cut')).toBe(-150);
        expect(trackerKcal(tracker({ adjustment }), 'bulk')).toBe(0);
        expect(trackerKcal(tracker({ adjustment, mode: 'off' }), 'cut')).toBe(0);
    });
});

describe('weightTrend', () => {
    it('gives the kg per week of the last three weeks', () => {
        expect(weightTrend(historyMoving(-0.2), {}, TODAY)).toBeCloseTo(-0.2, 5);
    });

    it('needs six weigh-ins over two weeks', () => {
        const few: WeightHistory = { '2026-12-19': { weight: 80, timestamp: '' }, '2026-12-20': { weight: 79.8, timestamp: '' } };
        expect(weightTrend(few, {}, TODAY)).toBeNull();
    });

    it('lets a weigh-in of a stressful day count half', () => {
        const history = historyMoving(-0.2);
        history[TODAY] = { weight: 81, timestamp: '' };
        const plain = weightTrend(history, {}, TODAY) ?? 0;
        const stressful = weightTrend(history, { [TODAY]: 5 }, TODAY) ?? 0;
        expect(stressful).toBeLessThan(plain);
    });
});

describe('suggestTrackerChange', () => {
    it('lowers a cut\'s target by at most 150 kcal when the weight falls too slowly', () => {
        // Aimed at −0.4 kg a week, losing 0.2: 0.2 kg × 7700 / 7 = 220 kcal a day, capped at 150.
        const suggestion = suggestTrackerChange(input());
        expect(suggestion).toMatchObject({ kind: 'change', kcalChange: -150, adjustment: { phase: 'cut', kcal: -150, changedOn: TODAY } });
    });

    it('raises a bulk\'s target when the weight climbs too slowly, in small steps', () => {
        // Aimed at +0.2 kg a week, gaining 0.1: 110 kcal a day more.
        expect(suggestTrackerChange(input({ phase: 'bulk', history: historyMoving(0.1) }))).toMatchObject({ kind: 'change', kcalChange: 110 });
    });

    it('changes nothing on pace, while off, too soon after a change, or after a suggestion was turned down', () => {
        expect(suggestTrackerChange(input({ history: historyMoving(-0.4) }))).toEqual({ kind: 'none' });
        expect(suggestTrackerChange(input({ tracker: tracker({ mode: 'off' }) }))).toEqual({ kind: 'none' });
        const changed = { phase: 'cut' as const, kcal: -150, changedOn: '2026-12-16' };
        expect(suggestTrackerChange(input({ tracker: tracker({ adjustment: changed }) }))).toEqual({ kind: 'none' });
        expect(suggestTrackerChange(input({ tracker: tracker({ dismissedOn: '2026-12-15' }) }))).toEqual({ kind: 'none' });
    });

    it('builds on an earlier change a week old, and starts again in another phase', () => {
        const earlier = { phase: 'cut' as const, kcal: -150, changedOn: '2026-12-13' };
        expect(suggestTrackerChange(input({ tracker: tracker({ adjustment: earlier }) }))).toMatchObject({ adjustment: { kcal: -300 } });
        const otherPhase = { ...earlier, phase: 'bulk' as const };
        expect(suggestTrackerChange(input({ tracker: tracker({ adjustment: otherPhase }) }))).toMatchObject({ adjustment: { kcal: -150 } });
    });

    it('expects no loss on refeed days, and does not lower the target in the week after one (#446)', () => {
        // Aimed at −0.4 kg a week; a tenth of the days were refeed days, so 0.36 is on pace.
        const earlier = ['2026-12-05', '2026-12-06'];
        const suggestion = suggestTrackerChange(input({ refeedDays: earlier }));
        expect(suggestion).toMatchObject({ kind: 'change' });
        if (suggestion.kind === 'change') expect(suggestion.expectedKgPerWeek).toBeCloseTo(-0.36);
        expect(suggestTrackerChange(input({ refeedDays: ['2026-12-19'] }))).toEqual({ kind: 'none' });
        expect(suggestTrackerChange(input({ phase: 'bulk', history: historyMoving(0.1), refeedDays: ['2026-12-19'] }))).toMatchObject({ kind: 'change' });
    });

    it('does not lower the target after a stressful week, but would still raise it (#317)', () => {
        // Five days at 5 and two that were not rated, which count as 3: 4.4 on average.
        const stressful = Object.fromEntries([TODAY, '2026-12-19', '2026-12-18', '2026-12-17', '2026-12-16'].map(day => [day, 5 as const]));
        expect(suggestTrackerChange(input({ stress: stressful }))).toMatchObject({ kind: 'stress' });
        expect(suggestTrackerChange(input({ phase: 'bulk', history: historyMoving(0.1), stress: stressful }))).toMatchObject({ kind: 'change' });
        // One stressful day among ordinary ones does not make a stressful week.
        expect(suggestTrackerChange(input({ stress: { [TODAY]: 5 } }))).toMatchObject({ kind: 'change' });
    });
});

describe('taking, turning down and resetting a change', () => {
    const change: TrackerChange = {
        kind: 'change',
        kcalChange: -150,
        adjustment: { phase: 'cut', kcal: -150, changedOn: TODAY },
        actualKgPerWeek: -0.2,
        expectedKgPerWeek: -0.4,
    };

    it('notes a change made by itself, and none the user confirmed', () => {
        expect(applyTrackerChange(tracker(), change, true)).toMatchObject({
            adjustment: change.adjustment,
            unseenChange: { kcalChange: -150, actualKgPerWeek: -0.2, expectedKgPerWeek: -0.4 },
        });
        expect(applyTrackerChange(tracker(), change, false).unseenChange).toBeNull();
    });

    it('keeps the note through storing and reading', () => {
        const stored = JSON.parse(JSON.stringify(applyTrackerChange(tracker(), change, true)));
        expect(normalizeSmartTracker(stored).unseenChange).toEqual({ kcalChange: -150, actualKgPerWeek: -0.2, expectedKgPerWeek: -0.4 });
    });

    it('asks again a week after a suggestion was turned down', () => {
        const dismissed = dismissTrackerChange(tracker(), TODAY);
        expect(dismissed.dismissedOn).toBe(TODAY);
        expect(suggestTrackerChange(input({ tracker: dismissed }))).toEqual({ kind: 'none' });
        const weekEarlier = toLocalISODate(addDays(fromLocalISODate(TODAY), -7));
        expect(suggestTrackerChange(input({ tracker: dismissTrackerChange(tracker(), weekEarlier) })).kind).toBe('change');
    });

    it('drops the change and its note for a new phase', () => {
        const reset = resetTrackerChange(applyTrackerChange(tracker(), change, true));
        expect(reset.adjustment).toBeNull();
        expect(reset.unseenChange).toBeNull();
    });
});
