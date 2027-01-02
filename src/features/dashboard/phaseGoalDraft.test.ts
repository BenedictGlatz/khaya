import { judgePhaseGoal } from '@core/calculations';
import { draftOutcome, placeOnScale, weeksShown, withPercentStep, withWayOut, withWeekStep, withWeightStep } from './phaseGoalDraft';
import type { DraftBasis, PhaseDraft } from './phaseGoalDraft';

const BASIS: DraftBasis = { phase: 'cut', startWeight: 95.6, tdee: 2800, generalPercent: -15, manualOffset: 0 };
const GENERAL: PhaseDraft = { days: 84, goal: null };

describe('draftOutcome', () => {
    it('goes by the general percentage until something is set', () => {
        const { percent, goalWeight, result } = draftOutcome(GENERAL, BASIS);
        expect(percent).toBe(-15);
        // 420 kcal a day are 0.38 kg a week.
        expect(goalWeight).toBeCloseTo(91.02, 2);
        expect(result).toMatchObject({ kind: 'judged', judgement: 'gentle', pace: { kcalPerDay: 2380 } });
    });

    it('works out the calories of a weight, and the weight of calories', () => {
        const byWeight = draftOutcome({ days: 84, goal: { kind: 'weight', weight: 89 } }, BASIS);
        expect(byWeight.percent).toBeCloseTo(-21.6, 1);
        const byPercent = draftOutcome({ days: 84, goal: { kind: 'percent', percent: byWeight.percent } }, BASIS);
        expect(byPercent.goalWeight).toBeCloseTo(89);
        expect(byPercent.result).toEqual({ ...byWeight.result, pace: expect.anything(), reached: expect.anything() });
    });

    it('keeps what was set last when the length changes', () => {
        const weight = withWeekStep({ days: 84, goal: { kind: 'weight', weight: 89 } }, 1);
        expect(weight).toEqual({ days: 91, goal: { kind: 'weight', weight: 89 } });
        expect(draftOutcome(weight, BASIS).percent).toBeGreaterThan(-21);
        const percent = withWeekStep({ days: 84, goal: { kind: 'percent', percent: -20 } }, 1);
        expect(draftOutcome(percent, BASIS)).toMatchObject({ percent: -20, goalWeight: expect.closeTo(88.98, 1) });
    });

    it('shows the calories at the limit for a weight that would need fewer', () => {
        expect(draftOutcome({ days: 84, goal: { kind: 'weight', weight: 70 } }, BASIS).percent).toBeCloseTo(-50);
    });

    it('tells a goal in the wrong direction and a phase without days', () => {
        expect(draftOutcome({ days: 84, goal: { kind: 'weight', weight: 97 } }, BASIS)).toMatchObject({ percent: expect.closeTo(4.58, 1), result: { kind: 'wrongDirection' } });
        expect(draftOutcome({ days: 0, goal: null }, BASIS).result.kind).toBe('unknown');
    });
});

describe('the steps', () => {
    it('go to the next half kilo and the next whole percent', () => {
        expect(withWeightStep(GENERAL, 91.02, -1).goal).toEqual({ kind: 'weight', weight: 91 });
        expect(withWeightStep(GENERAL, 91.02, 1).goal).toEqual({ kind: 'weight', weight: 91.5 });
        expect(withWeightStep(GENERAL, 91, -1).goal).toEqual({ kind: 'weight', weight: 90.5 });
        expect(withPercentStep(GENERAL, 'cut', -21.6, -1).goal).toEqual({ kind: 'percent', percent: -23 });
        expect(withPercentStep(GENERAL, 'cut', 0, 1).goal).toEqual({ kind: 'percent', percent: 0 });
        expect(withPercentStep(GENERAL, 'bulk', 50, 1).goal).toEqual({ kind: 'percent', percent: 50 });
    });

    it('keep the length between one week and a year, also for a phase that is over', () => {
        expect(withWeekStep({ days: 10, goal: null }, -1).days).toBe(7);
        expect(withWeekStep({ days: 364, goal: null }, 1).days).toBe(364);
        expect(withWeekStep({ days: -5, goal: null }, 1).days).toBe(7);
        expect([-5, 0, 6, 7, 18].map(weeksShown)).toEqual([0, 0, 1, 1, 3]);
    });

    it('take a way out', () => {
        const draft: PhaseDraft = { days: 80, goal: { kind: 'weight', weight: 82 } };
        const { result } = draftOutcome(draft, BASIS);
        if (result.kind !== 'judged' || !result.waysOut?.moreWeeks) throw new Error('no ways out');
        const longer = withWayOut(draft, result.waysOut.moreWeeks);
        expect(longer).toEqual({ days: 15 * 7, goal: { kind: 'weight', weight: 82 } });
        const nearer = withWayOut(draft, result.waysOut.nearerWeight);
        expect(nearer.days).toBe(80);
        for (const way of [longer, nearer]) expect(draftOutcome(way, BASIS).result).toMatchObject({ judgement: 'good', waysOut: null });
    });
});

describe('placeOnScale', () => {
    it('puts each judgement into its part', () => {
        expect(placeOnScale('cut', 0)).toBe(0);
        expect(placeOnScale('cut', -0.5)).toBeCloseTo(1 / 3.2);
        expect(placeOnScale('cut', -1)).toBeCloseTo(2.2 / 3.2);
        expect(placeOnScale('bulk', 0.375)).toBeCloseTo(0.5);
        expect(placeOnScale('cut', -9)).toBe(1);
    });

    it('agrees with the judgement', () => {
        const result = judgePhaseGoal({ phase: 'bulk', startWeight: 80, goalWeight: 84, weeks: 8, tdee: 2600 });
        expect(result).toMatchObject({ judgement: 'tooFast' });
        expect(result.kind === 'judged' && placeOnScale('bulk', result.pace.percentPerWeek)).toBeGreaterThan(2.2 / 3.2);
    });
});
