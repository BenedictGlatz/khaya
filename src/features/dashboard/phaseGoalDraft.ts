/**
 * What the sheet of a phase is about while the user changes it (#611): its length, and its goal as a weight or as calories.
 * The one set last stays when the length changes, the other one follows. Free of React.
 */
import { GOAL_WEIGHT_LIMITS, GOOD_PACE_PERCENT, OWN_PERCENT_LIMITS, PLANNED_WEEKS_LIMITS, judgePhaseGoal, kcalPerDayFor, weightFromPercent } from '@core/calculations';
import type { ChangingPhase, PhaseGoal, PhaseGoalResult, PhasePace } from '@core/calculations';

const DAYS_PER_WEEK = 7;
const FULL_PERCENT = 100;
/** One tap on the goal weight, in kg. */
export const GOAL_WEIGHT_STEP = 0.5;
// What floating-point dust may add to a weight that is a whole step already.
const DUST = 1e-6;
// The scale of the pace: its three parts are this wide, and "too fast" ends at twice the fastest good pace.
const SCALE_PARTS = [1, 1.2, 1] as const;
const TOO_FAST_END = 2;

/** What the sheet holds until it is saved. */
export interface PhaseDraft {
    /** The days the phase has for its goal. */
    days: number;
    /** What was set last; null for the general percentage. */
    goal: PhaseGoal | null;
}

/** What a draft is worked out from. */
export interface DraftBasis {
    phase: ChangingPhase;
    startWeight: number;
    tdee: number;
    /** The general percentage of the phase, from the settings. */
    generalPercent: number;
    manualOffset: number;
}

/** What follows from a draft. */
export interface DraftOutcome {
    /** The weight at the end, in kg. */
    goalWeight: number;
    /** The calories in % of the TDEE. */
    percent: number;
    result: PhaseGoalResult;
}

/**
 * Works out the calories of a goal weight, or the weight that calories lead to, and judges the pace.
 * @param draft - The length and the goal
 * @param basis - The phase, its start weight and the TDEE
 * @returns Both numbers and the judgement
 */
export const draftOutcome = ({ days, goal }: PhaseDraft, { phase, startWeight, tdee, generalPercent, manualOffset }: DraftBasis): DraftOutcome => {
    const weeks = days / DAYS_PER_WEEK;
    if (goal?.kind === 'weight') {
        const result = judgePhaseGoal({ phase, startWeight, goalWeight: goal.weight, weeks, tdee });
        // Beyond the limit, the calories that really come of it; the wrong way round, those the weight would take.
        const wanted = weeks > 0 && tdee > 0 ? (kcalPerDayFor((goal.weight - startWeight) / weeks) / tdee) * FULL_PERCENT : 0;
        return { goalWeight: goal.weight, percent: result.kind === 'judged' ? result.reached.percentOfTdee : wanted, result };
    }
    const percent = goal?.percent ?? generalPercent;
    const goalWeight = weightFromPercent({ startWeight, weeks, tdee }, percent, manualOffset) ?? startWeight;
    return { goalWeight, percent, result: judgePhaseGoal({ phase, startWeight, goalWeight, weeks, tdee }) };
};

// The next whole step from a value between two steps.
const nextStep = (value: number, step: number, direction: 1 | -1): number => {
    const steps = value / step;
    return (direction > 0 ? Math.floor(steps + DUST) + 1 : Math.ceil(steps - DUST) - 1) * step;
};

/**
 * One tap on the goal weight's − or +.
 * @param draft - The draft
 * @param shown - The weight shown now
 * @param direction - -1 for minus, 1 for plus
 * @returns The draft with that goal weight
 */
export const withWeightStep = (draft: PhaseDraft, shown: number, direction: 1 | -1): PhaseDraft => {
    const weight = Math.min(GOAL_WEIGHT_LIMITS.max, Math.max(GOAL_WEIGHT_LIMITS.min, nextStep(shown, GOAL_WEIGHT_STEP, direction)));
    return { ...draft, goal: { kind: 'weight', weight } };
};

/**
 * One tap on the calories' − or +: a whole percent.
 * @param draft - The draft
 * @param phase - The phase, for its limits
 * @param shown - The percentage shown now
 * @param direction - -1 for minus, 1 for plus
 * @returns The draft with those calories
 */
export const withPercentStep = (draft: PhaseDraft, phase: ChangingPhase, shown: number, direction: 1 | -1): PhaseDraft => {
    const { min, max } = OWN_PERCENT_LIMITS[phase];
    // Adding 0 turns -0 into 0.
    return { ...draft, goal: { kind: 'percent', percent: Math.min(max, Math.max(min, nextStep(Math.round(shown), 1, direction))) + 0 } };
};

/**
 * The length of a phase as shown, in whole weeks; a week that has begun counts.
 * @param days - Its days
 * @returns The weeks, 0 for a phase that is over
 */
export const weeksShown = (days: number): number => Math.max(0, Math.ceil(days / DAYS_PER_WEEK));

/**
 * One tap on the length's − or +: a week, the goal stays.
 * @param draft - The draft
 * @param direction - -1 for minus, 1 for plus
 * @returns The draft with that length, never under one week or over the longest phase
 */
export const withWeekStep = (draft: PhaseDraft, direction: 1 | -1): PhaseDraft => {
    const days = Math.max(0, draft.days) + direction * DAYS_PER_WEEK;
    return { ...draft, days: Math.min(PLANNED_WEEKS_LIMITS.max * DAYS_PER_WEEK, Math.max(PLANNED_WEEKS_LIMITS.min * DAYS_PER_WEEK, days)) };
};

/**
 * Takes one of the two ways out of a goal that is too fast.
 * @param draft - The draft
 * @param way - More weeks, or a nearer weight
 * @returns The draft with its weight and its length
 */
export const withWayOut = (draft: PhaseDraft, way: PhasePace): PhaseDraft => ({
    days: Number.isInteger(way.weeks) ? way.weeks * DAYS_PER_WEEK : draft.days, goal: { kind: 'weight', weight: way.goalWeight },
});

/**
 * Where a pace stands on the scale from gentle to too fast.
 * @param phase - Cut or bulk
 * @param percentPerWeek - The change per week in % of the body weight
 * @returns 0 at the left end, 1 at the right
 */
export const placeOnScale = (phase: ChangingPhase, percentPerWeek: number): number => {
    const { slowest, fastest } = GOOD_PACE_PERCENT[phase];
    const percent = Math.abs(percentPerWeek);
    const ends = [slowest, fastest, fastest * TOO_FAST_END];
    const whole = SCALE_PARTS.reduce((sum, part) => sum + part, 0);
    let place = 0;
    let from = 0;
    for (const [part, end] of ends.entries()) {
        place += (SCALE_PARTS[part] ?? 0) * Math.min(1, Math.max(0, (percent - from) / (end - from)));
        from = end;
    }
    return place / whole;
};

export { SCALE_PARTS };
