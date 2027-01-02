import { MINIMUM_TARGET_CALORIES } from '@core/constants';
import type { UserProfile } from '@core/storage/types';
import { addDays, toLocalISODate } from '@core/utils/dates';
import { calculateTargetCalories } from './calculations';
import { dailyTargets, profileTdee } from './dailyTargets';
import { goalCalorieLimits, goalSetToday, normalizePhaseGoal, paceOfGoal, phaseTargetCalories, runningOwnPace, runningPhaseGoal, steadyWeight } from './ownGoal';
import { judgePhaseGoal } from './phaseGoal';
import { datePlannedPhases } from './plannedPhases';
import { normalizeSmartTracker, suggestTrackerChange } from './smartTracker';
import { forecastWeight, phasePaces } from './weightForecast';

const TODAY = new Date(2027, 0, 2);
const TODAY_KEY = '2027-01-02';
const END = addDays(TODAY, 84);
const settingsWith = (goal: unknown, changes: object = {}) => ({
    goalPhase: 'cut', phaseEndDate: END.toISOString(), phaseGoal: { phase: 'cut', goal, from: { date: TODAY_KEY, weight: 95 } }, ...changes,
});
const profileWith = (settings: object): UserProfile => ({
    name: 'Sam', weight: 95, height: 188, gender: 'M', birthday: '1992-01-01', kcalAdjustment: 0,
    activities: { sleep: 8, sitLie: 0, sit: 9, sitWalk: 3, walkStand: 2, stressful: 2 }, settings,
} as unknown as UserProfile);
const TO_89 = { kind: 'weight', weight: 89 } as const;

describe('reading a stored goal', () => {
    it('takes a weight or a percentage within the limits, and nothing else', () => {
        expect(normalizePhaseGoal(TO_89, 'cut')).toEqual(TO_89);
        expect(normalizePhaseGoal({ kind: 'percent', percent: -70 }, 'cut')).toEqual({ kind: 'percent', percent: -50 });
        expect(normalizePhaseGoal({ kind: 'percent', percent: -10 }, 'bulk')).toEqual({ kind: 'percent', percent: 0 });
        for (const nonsense of [null, 'x', {}, { kind: 'weight', weight: 8.9 }, { kind: 'weight', weight: '89' }, { kind: 'percent' }]) {
            expect(normalizePhaseGoal(nonsense, 'cut')).toBeNull();
        }
        expect(normalizePhaseGoal(TO_89, 'maintenance')).toBeNull();
    });

    it('leaves a goal of another phase behind, which an older version may not have cleared', () => {
        expect(runningPhaseGoal(settingsWith(TO_89))?.goal).toEqual(TO_89);
        expect(runningPhaseGoal({ ...settingsWith(TO_89), goalPhase: 'bulk' })).toBeNull();
        expect(runningPhaseGoal(settingsWith(TO_89, { phaseGoal: { phase: 'cut', goal: TO_89 } }))).toBeNull();
        expect(runningPhaseGoal({})).toBeNull();
    });
});

describe('the pace a goal asks for', () => {
    it('is a straight line from the day it was set to the end of the phase', () => {
        // 6 kg in 84 days.
        expect(runningOwnPace(settingsWith(TO_89))).toEqual({ kind: 'kg', kgPerWeek: expect.closeTo(-0.5) });
        expect(runningOwnPace(settingsWith({ kind: 'percent', percent: -20 }))).toEqual({ kind: 'percent', percent: -20 });
    });

    it('is none without days to reach it in', () => {
        expect(paceOfGoal(TO_89, 95, 0)).toBeNull();
        expect(runningOwnPace(settingsWith(TO_89, { phaseEndDate: null }))).toBeNull();
    });
});

describe('phaseTargetCalories', () => {
    it('is the general percentage without a goal', () => {
        const input = { tdee: 2800, phase: 'cut' as const, phasePercents: { cut: -18 }, manualOffset: 50, trackerKcal: -100 };
        expect(phaseTargetCalories({ ...input, own: null })).toBe(calculateTargetCalories(2800, 'cut', -50, { cut: -18 }));
        expect(phaseTargetCalories({ ...input, own: { kind: 'percent', percent: -25 } })).toBe(2100 - 50);
    });

    it('is the pace of a goal weight, whatever the manual offset, and the smart target on top', () => {
        const input = { tdee: 2800, phase: 'cut' as const, own: { kind: 'kg', kgPerWeek: -0.5 } as const, manualOffset: 50 };
        expect(phaseTargetCalories(input)).toBe(2250);
        expect(phaseTargetCalories({ ...input, trackerKcal: -100 })).toBe(2150);
    });

    it('never goes below the least kcal, nor further than half the TDEE either way', () => {
        const calories = (tdee: number, kgPerWeek: number, trackerKcal = 0) => phaseTargetCalories({ tdee, phase: 'cut', own: { kind: 'kg', kgPerWeek }, trackerKcal });
        expect(calories(1700, -2)).toBe(MINIMUM_TARGET_CALORIES);
        expect(calories(1700, -2, -150)).toBe(MINIMUM_TARGET_CALORIES);
        expect(calories(3000, -3)).toBe(1500);
        expect(calories(3000, 3)).toBe(4500);
        expect(goalCalorieLimits(1000)).toEqual({ least: 1200, most: 1500 });
    });
});

describe('steadyWeight', () => {
    const record = (weight: number) => ({ weight, timestamp: '' });

    it('is the median of the latest weigh-ins, so one odd day does not count', () => {
        const history = { '2027-01-02': record(97.4), '2027-01-01': record(95.2), '2026-12-31': record(95.4), '2026-12-30': record(95), '2026-12-29': record(95.3), '2026-12-20': record(99) };
        expect(steadyWeight(history, TODAY_KEY)).toBe(95.3);
        expect(steadyWeight({ '2027-01-02': record(95), '2027-01-01': record(95.4) }, TODAY_KEY)).toBe(95.2);
    });

    it('knows nothing from weigh-ins long ago or ahead', () => {
        expect(steadyWeight({ '2026-12-01': record(95), '2027-02-01': record(80) }, TODAY_KEY)).toBeNull();
    });
});

describe('goalSetToday', () => {
    it('notes the day and the weight, for a phase that changes it', () => {
        expect(goalSetToday('cut', TO_89, TODAY, 95)).toEqual({ phase: 'cut', goal: TO_89, from: { date: TODAY_KEY, weight: 95 } });
        expect(goalSetToday('maintenance', TO_89, TODAY, 95)).toBeNull();
        expect(goalSetToday('cut', null, TODAY, 95)).toBeNull();
        expect(goalSetToday('cut', TO_89, TODAY, null)).toBeNull();
    });
});

describe('everything that goes by the phase uses its goal', () => {
    const profile = profileWith(settingsWith(TO_89));
    const tdee = profileTdee(profile, 95, null);
    const judged = judgePhaseGoal({ phase: 'cut', startWeight: 95, goalWeight: 89, weeks: 12, tdee });
    if (judged.kind !== 'judged') throw new Error(judged.kind);

    it('the daily target is what the sheet says, and other phases keep their percentage', () => {
        expect(dailyTargets(profile, 95, 'cut').calories).toBe(judged.pace.kcalPerDay);
        expect(dailyTargets(profile, 95, 'bulk').calories).toBe(Math.round(tdee * 1.1));
    });

    it('the forecast arrives at the goal, for the running phase and a planned one, smart target on or off', () => {
        for (const mode of ['off', 'auto']) {
            const settings = settingsWith(TO_89, { smartTracker: { mode } });
            const points = forecastWeight({
                from: { date: TODAY_KEY, weight: 95 }, today: TODAY, phase: 'cut', phaseEnd: END, own: runningOwnPace(settings), days: 400,
                planned: datePlannedPhases([{ phase: 'maintenance', weeks: 2 }, { phase: 'bulk', weeks: 16, goal: { kind: 'weight', weight: 93 } }], END, TODAY),
                paceOf: phasePaces(profileWith(settings), 95, null),
            });
            const ends = points.filter(point => point.phaseEnd).map(point => point.weight);
            expect(ends[0]).toBeCloseTo(89, 1);
            expect(ends[2]).toBeCloseTo(93, 1);
        }
    });

    it('the smart target aims at its pace, from weigh-ins since it was set', () => {
        const weighIns = (from: number, count: number, kgPerDay: number) => Object.fromEntries(Array.from({ length: count }, (_, index) =>
            [toLocalISODate(addDays(TODAY, from + index)), { weight: 95 + index * kgPerDay, timestamp: '' }]));
        const input = {
            tracker: normalizeSmartTracker({ mode: 'auto' }), phase: 'cut' as const, stress: {}, weightKg: 95, goal: { kgPerWeek: -0.5, since: TODAY_KEY },
        };
        // Weeks without a loss before the goal say nothing about it.
        expect(suggestTrackerChange({ ...input, history: weighIns(-20, 21, 0), today: TODAY_KEY })).toEqual({ kind: 'none' });
        // Three weeks on it at 0.35 kg a week: too slow for 0.5.
        const later = suggestTrackerChange({ ...input, history: weighIns(0, 21, -0.05), today: toLocalISODate(addDays(TODAY, 20)) });
        expect(later).toMatchObject({ kind: 'change', kcalChange: -150, expectedKgPerWeek: -0.5 });
    });
});
