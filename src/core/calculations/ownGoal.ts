/**
 * A phase's own goal (#611, ADR 0092): a weight to reach by its end, or its own calories in % of the TDEE, in place of the
 * general percentage per phase. This module reads what is stored and turns it into the phase's calorie target, the one
 * place the daily target, the forecast and the smart target take it from.
 */
import {
    PHASE_PERCENT_MAX_BULK, PHASE_PERCENT_MAX_CUT, PHASE_PERCENT_MIN_BULK, PHASE_PERCENT_MIN_CUT, calculateTargetCalories, normalizeGoalPhase,
} from './calculations';
import type { GoalPhase, RawProfileSettings } from './calculations';
import { kcalPerDayFor } from './smartTracker';
import { MINIMUM_TARGET_CALORIES } from '@core/constants';
import { daysBetween, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import type { ISODate, WeightHistory } from '@core/storage/types';

const DAYS_PER_WEEK = 7;
const FULL_PERCENT = 100;
/** Goal weights outside this are typing mistakes, in kg. */
export const GOAL_WEIGHT_LIMITS = { min: 30, max: 300 } as const;
// The weight a goal starts from is the median of the latest weigh-ins, so one day two kilos off does not shape the phase.
const STEADY_WEIGH_INS = 5;
const STEADY_DAYS = 14;

/** A phase that is meant to change the weight. */
export type ChangingPhase = Exclude<GoalPhase, 'maintenance'>;

/** How far a phase's calories may lie from the TDEE, in %. */
export const OWN_PERCENT_LIMITS: Readonly<Record<ChangingPhase, { min: number; max: number }>> = {
    cut: { min: PHASE_PERCENT_MIN_CUT, max: PHASE_PERCENT_MAX_CUT },
    bulk: { min: PHASE_PERCENT_MIN_BULK, max: PHASE_PERCENT_MAX_BULK },
};

/** What the user set for a phase last: the weight at its end in kg, or its calories in % of the TDEE. The other one follows. */
export type PhaseGoal = { kind: 'weight'; weight: number } | { kind: 'percent'; percent: number };

/** The goal of the running phase, and when and at which weight it was set: a weight is reached in a straight line from there. */
export interface RunningPhaseGoal {
    /** The phase it belongs to; switching to another leaves it behind. */
    phase: ChangingPhase;
    goal: PhaseGoal;
    from: { date: ISODate; weight: number };
}

/** A goal worked out for the days it has: the calories in % of the TDEE, or the pace in kg per week. */
export type OwnPace = { kind: 'percent'; percent: number } | { kind: 'kg'; kgPerWeek: number };

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const isISODate = (value: unknown): value is ISODate => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

/**
 * Whether a phase can have a goal of its own.
 * @param phase - The phase
 * @returns True for a cut and a bulk
 */
export const isChangingPhase = (phase: GoalPhase): phase is ChangingPhase => phase !== 'maintenance';

/**
 * Makes a stored goal safe to use.
 * @param stored - Whatever is stored, possibly nothing
 * @param phase - The phase it belongs to
 * @returns The goal, or null without a usable one
 */
export const normalizePhaseGoal = (stored: unknown, phase: GoalPhase): PhaseGoal | null => {
    if (!isObject(stored) || !isChangingPhase(phase)) return null;
    if (stored.kind === 'percent' && isNumber(stored.percent)) {
        const { min, max } = OWN_PERCENT_LIMITS[phase];
        return { kind: 'percent', percent: clamp(stored.percent, min, max) };
    }
    if (stored.kind === 'weight' && isNumber(stored.weight) && stored.weight >= GOAL_WEIGHT_LIMITS.min && stored.weight <= GOAL_WEIGHT_LIMITS.max) {
        return { kind: 'weight', weight: stored.weight };
    }
    return null;
};

/**
 * The goal of the running phase.
 * @param settings - The stored profile settings
 * @returns It, or null without one, or when it was set for another phase
 */
export const runningPhaseGoal = (settings: RawProfileSettings | null | undefined): RunningPhaseGoal | null => {
    const stored = settings?.phaseGoal;
    const phase = normalizeGoalPhase(settings?.goalPhase);
    if (!isObject(stored) || stored.phase !== phase || !isChangingPhase(phase)) return null;
    const goal = normalizePhaseGoal(stored.goal, phase);
    const from = stored.from;
    if (!goal || !isObject(from) || !isISODate(from.date) || !isNumber(from.weight) || !(from.weight > 0)) return null;
    return { phase, goal, from: { date: from.date, weight: from.weight } };
};

/**
 * The pace a goal asks for.
 * @param goal - The goal
 * @param startWeight - The weight it starts from, in kg
 * @param days - The days until its end
 * @returns Its calories or its pace, or null with no day left to reach a weight in
 */
export const paceOfGoal = (goal: PhaseGoal, startWeight: number, days: number): OwnPace | null => {
    if (goal.kind === 'percent') return goal;
    return days > 0 ? { kind: 'kg', kgPerWeek: ((goal.weight - startWeight) / days) * DAYS_PER_WEEK } : null;
};

/**
 * The pace the goal of the running phase asks for. Past the end of the phase it stays as it was.
 * @param settings - The stored profile settings
 * @returns It, or null while the phase goes by the general percentage
 */
export const runningOwnPace = (settings: RawProfileSettings | null | undefined): OwnPace | null => {
    const running = runningPhaseGoal(settings);
    if (!running) return null;
    const end = new Date(String(settings?.phaseEndDate));
    const days = Number.isNaN(end.getTime()) ? 0 : daysBetween(fromLocalISODate(running.from.date), end);
    return paceOfGoal(running.goal, running.from.weight, days);
};

/**
 * The least and the most a phase's goal can make the daily target, whatever it asks for.
 * @param tdee - Total daily energy expenditure in kcal
 * @returns Both in kcal
 */
export const goalCalorieLimits = (tdee: number): { least: number; most: number } => ({
    least: Math.max(MINIMUM_TARGET_CALORIES, Math.round(tdee * (1 + PHASE_PERCENT_MIN_CUT / FULL_PERCENT))),
    most: Math.max(MINIMUM_TARGET_CALORIES, Math.round(tdee * (1 + PHASE_PERCENT_MAX_BULK / FULL_PERCENT))),
});

/** What {@link phaseTargetCalories} works from. */
export interface PhaseTargetInput {
    tdee: number;
    phase: GoalPhase;
    /** The general percentage of each phase, from the settings. */
    phasePercents?: Partial<Record<GoalPhase, unknown>> | null;
    /** The phase's own goal, or null for the general percentage. */
    own: OwnPace | null;
    /** The manual offset of the profile. A goal weight says itself what to eat, so it does not count there. */
    manualOffset?: number;
    /** What the smart target changed (#316). */
    trackerKcal?: number;
}

/**
 * The daily calories of a phase: the one place where its own goal or the general percentage becomes kcal.
 * @param input - The TDEE, the phase, its goal and the offsets
 * @returns Whole kcal, never below {@link MINIMUM_TARGET_CALORIES}
 */
export const phaseTargetCalories = ({ tdee, phase, phasePercents, own, manualOffset = 0, trackerKcal = 0 }: PhaseTargetInput): number => {
    if (own?.kind !== 'kg') {
        const percents = own ? { [phase]: own.percent } : phasePercents;
        return calculateTargetCalories(tdee, phase, manualOffset + trackerKcal, percents);
    }
    const { least, most } = goalCalorieLimits(tdee);
    const wanted = clamp(Math.round(tdee + kcalPerDayFor(own.kgPerWeek)), least, most);
    return Math.max(MINIMUM_TARGET_CALORIES, Math.round(wanted + trackerKcal));
};

/**
 * The weight to start a goal from: the median of up to five weigh-ins of the last two weeks.
 * @param history - Every weigh-in, by date
 * @param today - Today, as 'YYYY-MM-DD'
 * @returns The weight in kg, or null without a weigh-in so recent
 */
export const steadyWeight = (history: WeightHistory, today: ISODate): number | null => {
    const weights = Object.entries(history)
        .filter(([date, record]) => date <= today && daysBetween(fromLocalISODate(date), fromLocalISODate(today)) <= STEADY_DAYS && record.weight > 0)
        .sort(([a], [b]) => b.localeCompare(a))
        .slice(0, STEADY_WEIGH_INS)
        .map(([, record]) => record.weight)
        .sort((a, b) => a - b);
    const upper = weights[Math.floor(weights.length / 2)];
    if (upper === undefined) return null;
    const lower = weights.length % 2 === 0 ? weights[weights.length / 2 - 1] ?? upper : upper;
    return Math.round(((lower + upper) / 2) * 10) / 10;
};

/**
 * The goal of the running phase as stored, set today at today's weight.
 * @param phase - The running phase
 * @param goal - What was set, or null to go by the general percentage again
 * @param today - The current date
 * @param weight - The weight it starts from, in kg, or null when unknown
 * @returns What to store, or null for no goal
 */
export const goalSetToday = (phase: GoalPhase, goal: PhaseGoal | null, today: Date, weight: number | null): RunningPhaseGoal | null =>
    (goal && weight && isChangingPhase(phase) ? { phase, goal, from: { date: toLocalISODate(today), weight } } : null);
