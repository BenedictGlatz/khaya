/**
 * How a phase's length, its goal weight and its daily kcal hang together (#611): any two give the third, and how fast
 * that is for the body. Like the forecast it counts 7700 kcal a kg and keeps today's TDEE, so both give the same numbers.
 *
 * Nothing calls it yet: step 2 of #611, the sheet of a single phase, will.
 */
import type { GoalPhase } from './calculations';
import { PLANNED_WEEKS_LIMITS } from './plannedPhases';
import { kcalPerDayFor, kgPerWeekFor } from './smartTracker';
import { MINIMUM_TARGET_CALORIES } from '@core/constants';

/** A phase that is meant to change the weight. */
export type ChangingPhase = Exclude<GoalPhase, 'maintenance'>;

/**
 * The good pace of a phase, in % of the body weight per week, whichever the direction.
 * - Cut: 0.5 to 1 %, to keep the muscle. Helms, Aragon & Fitschen 2014, PMC4033492.
 * - Bulk: 0.25 to 0.5 %, to gain little fat. Iraki et al. 2019, PMC6680710.
 */
export const GOOD_PACE_PERCENT: Readonly<Record<ChangingPhase, { slowest: number; fastest: number }>> = {
    cut: { slowest: 0.5, fastest: 1 },
    bulk: { slowest: 0.25, fastest: 0.5 },
};

/** How a pace is for the body: below the good range, in it, or above it. */
export type PaceJudgement = 'gentle' | 'good' | 'tooFast';

const FULL_PERCENT = 100;
// Goal weights are given to 0.1 kg.
const WEIGHT_STEPS_PER_KG = 10;
// What floating-point dust may add: exactly 1 % a week is still good, and exactly 12 weeks are not 13.
const DUST = 1e-9;

const directionOf = (phase: ChangingPhase): 1 | -1 => (phase === 'cut' ? -1 : 1);

/** What a phase means for each day and week. */
export interface PhasePace {
    weeks: number;
    /** The weight at its end, in kg. */
    goalWeight: number;
    /** kg per week, negative for losing. */
    kgPerWeek: number;
    /** The same in % of the weight at the start of the phase. */
    percentPerWeek: number;
    /** What to eat a day. */
    kcalPerDay: number;
    /** How far that is from the TDEE, in %; negative for a deficit. */
    percentOfTdee: number;
    /** Whether that is less than the app ever recommends, {@link MINIMUM_TARGET_CALORIES}. */
    isBelowMinimum: boolean;
}

/** The two ways to a goal at a pace that is good for the body. */
export interface WaysOut {
    /** The same weight in more weeks; null when even the longest phase is too short for it. */
    moreWeeks: PhasePace | null;
    /** The nearest weight to the goal the same weeks allow. */
    nearerWeight: PhasePace;
}

/** What {@link judgePhaseGoal} makes of a goal. */
export type PhaseGoalResult =
    /** The weight or the TDEE is not known. */
    | { kind: 'unknown' }
    /** A cut to a higher weight, or a bulk to a lower one. */
    | { kind: 'wrongDirection' }
    | {
        kind: 'judged';
        pace: PhasePace;
        judgement: PaceJudgement;
        /** Only for a goal that is too fast, or needs less than the least kcal. */
        waysOut: WaysOut | null;
    };

/** What a goal is judged by. */
export interface PhaseGoalInput {
    phase: ChangingPhase;
    /** The weight the phase starts at, in kg. */
    startWeight: number;
    /** The weight it should end at, in kg. */
    goalWeight: number;
    weeks: number;
    /** What the body uses a day, from `profileTdee`, in kcal. */
    tdee: number;
}

const paceTo = ({ startWeight, goalWeight, weeks, tdee }: Omit<PhaseGoalInput, 'phase'>): PhasePace => {
    const kgPerWeek = (goalWeight - startWeight) / weeks;
    const balance = kcalPerDayFor(kgPerWeek);
    const kcalPerDay = Math.round(tdee + balance);
    return {
        weeks, goalWeight, kgPerWeek, kcalPerDay,
        percentPerWeek: (kgPerWeek / startWeight) * FULL_PERCENT,
        percentOfTdee: (balance / tdee) * FULL_PERCENT,
        isBelowMinimum: kcalPerDay < MINIMUM_TARGET_CALORIES,
    };
};

/**
 * Says how fast a pace is for the body.
 * @param phase - Cut or bulk
 * @param percentPerWeek - The change per week in % of the body weight; its sign does not matter
 * @returns Gentle, good or too fast
 */
export const judgePace = (phase: ChangingPhase, percentPerWeek: number): PaceJudgement => {
    const { slowest, fastest } = GOOD_PACE_PERCENT[phase];
    const percent = Math.abs(percentPerWeek);
    if (percent > fastest + DUST) return 'tooFast';
    return percent < slowest - DUST ? 'gentle' : 'good';
};

// The fastest pace to recommend, in kg per week without a sign: the upper end of the good range, but in a cut no faster
// than eating the least kcal gives.
const fastestGoodKgPerWeek = ({ phase, startWeight, tdee }: Pick<PhaseGoalInput, 'phase' | 'startWeight' | 'tdee'>): number => {
    const good = (GOOD_PACE_PERCENT[phase].fastest / FULL_PERCENT) * startWeight;
    if (phase === 'bulk') return good;
    return Math.min(good, Math.max(0, kgPerWeekFor(tdee - MINIMUM_TARGET_CALORIES)));
};

const waysOutOf = (input: PhaseGoalInput): WaysOut => {
    const { phase, startWeight, goalWeight, weeks } = input;
    const fastest = fastestGoodKgPerWeek(input);
    const change = Math.abs(goalWeight - startWeight);
    const neededWeeks = fastest > 0 ? Math.ceil(change / fastest - DUST) : Infinity;
    // Rounded towards the start, so that the nearer weight is never a little too fast again.
    const reachable = Math.floor(fastest * weeks * WEIGHT_STEPS_PER_KG + DUST) / WEIGHT_STEPS_PER_KG;
    const nearer = Math.round((startWeight + directionOf(phase) * reachable) * WEIGHT_STEPS_PER_KG) / WEIGHT_STEPS_PER_KG;
    return {
        moreWeeks: neededWeeks <= PLANNED_WEEKS_LIMITS.max ? paceTo({ ...input, weeks: neededWeeks }) : null,
        nearerWeight: paceTo({ ...input, goalWeight: nearer }),
    };
};

/**
 * From a goal weight and a number of weeks to what to eat, and whether that is a good pace. A goal that is too fast, or
 * that would need less than the least kcal, comes with two ways out: more weeks, or a nearer weight.
 * @param input - The phase, its start and goal weight, its weeks and the TDEE
 * @returns The judgement, or why there is none
 */
export const judgePhaseGoal = (input: PhaseGoalInput): PhaseGoalResult => {
    const { phase, startWeight, goalWeight, weeks, tdee } = input;
    if (!(startWeight > 0) || !(goalWeight > 0) || !(weeks > 0) || !(tdee > 0)) return { kind: 'unknown' };
    if ((goalWeight - startWeight) * directionOf(phase) < 0) return { kind: 'wrongDirection' };
    const pace = paceTo(input);
    const judgement = judgePace(phase, pace.percentPerWeek);
    return { kind: 'judged', pace, judgement, waysOut: judgement === 'tooFast' || pace.isBelowMinimum ? waysOutOf(input) : null };
};

/**
 * The way back: from the kcal of a phase, in % of the TDEE, to the weight to expect at its end. Like the daily target it
 * never goes below the least kcal, so a larger deficit than that changes nothing.
 * @param input - The start of the phase, its weeks and the TDEE
 * @param percentOfTdee - How far to eat from the TDEE, in %; negative for a deficit
 * @returns The pace with the expected end weight, or null while the weight or the TDEE is not known
 */
export const phaseGoalFromPercent = (
    { startWeight, weeks, tdee }: Pick<PhaseGoalInput, 'startWeight' | 'weeks' | 'tdee'>, percentOfTdee: number,
): PhasePace | null => {
    if (!(startWeight > 0) || !(weeks > 0) || !(tdee > 0)) return null;
    const kcalPerDay = Math.max(MINIMUM_TARGET_CALORIES, Math.round(tdee * (1 + percentOfTdee / FULL_PERCENT)));
    return paceTo({ startWeight, weeks, tdee, goalWeight: startWeight + kgPerWeekFor(kcalPerDay - tdee) * weeks });
};
