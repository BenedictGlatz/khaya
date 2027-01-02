import { MINIMUM_TARGET_CALORIES } from '@core/constants';
import { addDays, toLocalISODate } from '@core/utils/dates';
import { profileTdee } from './dailyTargets';
import { judgePace, judgePhaseGoal, weightFromPercent } from './phaseGoal';
import type { PhaseGoalInput, PhaseGoalResult } from './phaseGoal';
import { PLANNED_WEEKS_LIMITS } from './plannedPhases';
import { forecastWeight, phasePaces } from './weightForecast';
import type { UserProfile } from '@core/storage/types';

const CUT: PhaseGoalInput = { phase: 'cut', startWeight: 95.6, goalWeight: 89, weeks: 12, tdee: 2800 };
const BULK: PhaseGoalInput = { phase: 'bulk', startWeight: 89, goalWeight: 94, weeks: 16, tdee: 2700 };

type Judged = Extract<PhaseGoalResult, { kind: 'judged' }>;
const judged = (input: PhaseGoalInput): Judged => {
    const result = judgePhaseGoal(input);
    if (result.kind !== 'judged') throw new Error(`not judged but ${result.kind}`);
    return result;
};

describe('judgePhaseGoal', () => {
    it('works out the pace and the kcal of a cut', () => {
        const { pace, judgement, waysOut } = judged(CUT);
        expect(pace.kgPerWeek).toBeCloseTo(-0.55);
        expect(pace.percentPerWeek).toBeCloseTo(-0.575, 2);
        // 0.55 kg a week are 605 kcal a day.
        expect(pace.kcalPerDay).toBe(2195);
        expect(pace.percentOfTdee).toBeCloseTo(-21.6, 1);
        expect(pace.isBeyondLimit).toBe(false);
        expect(judgement).toBe('good');
        expect(waysOut).toBeNull();
    });

    it('works out the pace and the kcal of a bulk', () => {
        const { pace, judgement } = judged(BULK);
        expect(pace.kgPerWeek).toBeCloseTo(0.3125);
        expect(pace.kcalPerDay).toBe(3044);
        expect(pace.percentOfTdee).toBeCloseTo(12.7, 1);
        expect(judgement).toBe('good');
    });

    it('offers more weeks or a nearer weight for a cut that is too fast, each at a good pace', () => {
        const { judgement, waysOut } = judged({ ...CUT, goalWeight: 82 });
        expect(judgement).toBe('tooFast');
        // 13.6 kg at 0.956 kg a week are 14.2 weeks.
        expect(waysOut?.moreWeeks).toMatchObject({ weeks: 15, goalWeight: 82, isBeyondLimit: false });
        // Twelve weeks of it are 11.47 kg, rounded towards the start.
        expect(waysOut?.nearerWeight).toMatchObject({ weeks: 12, goalWeight: 84.2 });
        for (const way of [waysOut?.moreWeeks, waysOut?.nearerWeight]) {
            expect(judgePace('cut', way?.percentPerWeek ?? Infinity)).toBe('good');
            expect(way?.kcalPerDay).toBe(Math.round(2800 + ((way?.kgPerWeek ?? 0) * 7700) / 7));
        }
    });

    it('offers the same for a bulk', () => {
        const { judgement, waysOut } = judged({ ...BULK, goalWeight: 99 });
        expect(judgement).toBe('tooFast');
        expect(waysOut?.moreWeeks).toMatchObject({ weeks: 23, goalWeight: 99 });
        expect(waysOut?.nearerWeight).toMatchObject({ weeks: 16, goalWeight: 96.1 });
        expect(waysOut?.nearerWeight.kcalPerDay).toBeLessThan(judged({ ...BULK, goalWeight: 99 }).pace.kcalPerDay);
    });

    it('has no longer way when even the longest phase is too short', () => {
        const { waysOut } = judged({ ...BULK, goalWeight: 130 });
        expect(waysOut?.moreWeeks).toBeNull();
        expect(waysOut?.nearerWeight.goalWeight).toBe(96.1);
        // The very longest still counts: 52 weeks at 0.5 kg.
        const longest = judged({ phase: 'bulk', startWeight: 100, goalWeight: 126, weeks: 10, tdee: 2700 });
        expect(longest.waysOut?.moreWeeks?.weeks).toBe(PLANNED_WEEKS_LIMITS.max);
    });

    it('says when it needs less than the least kcal, and keeps the ways out above them', () => {
        // 1 % a week of 60 kg are 660 kcal, more than the 400 there are above the least.
        const { pace, reached, judgement, waysOut } = judged({ phase: 'cut', startWeight: 60, goalWeight: 55.2, weeks: 8, tdee: 1600 });
        expect(judgement).toBe('good');
        expect(pace.isBeyondLimit).toBe(true);
        expect(pace.kcalPerDay).toBe(940);
        // Eating the least kcal it is 2.9 kg and not 4.8.
        expect(reached.kcalPerDay).toBe(MINIMUM_TARGET_CALORIES);
        expect(reached.goalWeight).toBeCloseTo(57.09, 2);
        expect(waysOut?.moreWeeks?.weeks).toBe(14);
        expect(waysOut?.moreWeeks?.kcalPerDay).toBeGreaterThanOrEqual(MINIMUM_TARGET_CALORIES);
        expect(waysOut?.nearerWeight.goalWeight).toBe(57.1);
        expect(waysOut?.nearerWeight.kcalPerDay).toBeGreaterThanOrEqual(MINIMUM_TARGET_CALORIES);
    });

    it('goes no more than half the TDEE above it either', () => {
        const { reached, pace } = judged({ phase: 'bulk', startWeight: 80, goalWeight: 100, weeks: 4, tdee: 2600 });
        expect(pace.isBeyondLimit).toBe(true);
        expect(reached.kcalPerDay).toBe(3900);
    });

    it('can only keep the weight when the TDEE is no more than the least kcal', () => {
        const { waysOut } = judged({ phase: 'cut', startWeight: 50, goalWeight: 48, weeks: 8, tdee: 1150 });
        expect(waysOut?.moreWeeks).toBeNull();
        expect(waysOut?.nearerWeight).toMatchObject({ goalWeight: 50, kgPerWeek: 0, kcalPerDay: 1150 });
    });

    it('tells a goal in the wrong direction apart, but keeping the weight is none', () => {
        expect(judgePhaseGoal({ ...CUT, goalWeight: 97 })).toEqual({ kind: 'wrongDirection' });
        expect(judgePhaseGoal({ ...BULK, goalWeight: 88 })).toEqual({ kind: 'wrongDirection' });
        expect(judged({ ...CUT, goalWeight: CUT.startWeight })).toMatchObject({ judgement: 'gentle', pace: { kcalPerDay: 2800 }, waysOut: null });
    });

    it('knows nothing without a weight, a length or a TDEE', () => {
        for (const missing of [{ startWeight: 0 }, { goalWeight: 0 }, { weeks: 0 }, { tdee: 0 }, { tdee: NaN }]) {
            expect(judgePhaseGoal({ ...CUT, ...missing })).toEqual({ kind: 'unknown' });
        }
    });
});

describe('judgePace', () => {
    it('counts both ends of the range as good', () => {
        expect([-0.49, -0.5, -1, -1.01].map(percent => judgePace('cut', percent))).toEqual(['gentle', 'good', 'good', 'tooFast']);
        expect([0.24, 0.25, 0.5, 0.51].map(percent => judgePace('bulk', percent))).toEqual(['gentle', 'good', 'good', 'tooFast']);
    });

    it('is not moved by floating-point dust', () => {
        // 70 kg, 0.7 kg a week for three weeks: exactly 1 %.
        expect(judged({ phase: 'cut', startWeight: 70, goalWeight: 67.9, weeks: 3, tdee: 2500 }).judgement).toBe('good');
    });
});

describe('weightFromPercent', () => {
    it('is the way back', () => {
        expect(weightFromPercent(CUT, judged(CUT).pace.percentOfTdee)).toBeCloseTo(CUT.goalWeight);
    });

    it('counts the manual offset', () => {
        // 77 kcal a day are 0.07 kg a week.
        expect(weightFromPercent({ startWeight: 80, weeks: 10, tdee: 2500 }, 0, 77)).toBeCloseTo(80.7);
    });

    it('is null without a weight or a TDEE', () => {
        expect(weightFromPercent({ startWeight: 0, weeks: 8, tdee: 1600 }, 10)).toBeNull();
        expect(weightFromPercent({ startWeight: 60, weeks: 8, tdee: 0 }, 10)).toBeNull();
    });

    it('agrees with the forecast the chart draws', () => {
        const profile = {
            name: 'Sam', weight: 80, height: 180, gender: 'M', birthday: '1990-01-01',
            activities: { sleep: 8, sitLie: 0, sit: 9, sitWalk: 3, walkStand: 2, stressful: 2 }, settings: { phasePercents: { cut: -20 } },
        } as unknown as UserProfile;
        const today = new Date(2026, 11, 22);
        const points = forecastWeight({
            from: { date: toLocalISODate(today), weight: 80 }, today, phase: 'cut', phaseEnd: addDays(today, 8 * 7), planned: [],
            paceOf: phasePaces(profile, 80, null), days: 365,
        });
        const expected = weightFromPercent({ startWeight: 80, weeks: 8, tdee: profileTdee(profile, 80, null) }, -20);
        expect(points.at(-1)?.weight).toBeCloseTo(expected ?? 0, 2);
    });
});
