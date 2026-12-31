// Steps and the cycling that counts in their place (#542, ADR 0072). Pure, so Start and the settings work it out alike.
import { CYCLING_MINUTES_PER_1000_STEPS, DEFAULT_STEPS_GOAL, MAX_CYCLING_MINUTES, MAX_STEPS, STEPS_GOAL_LIMITS } from '@core/constants';

const THOUSAND = 1000;
// What is missing is said in round numbers.
const MISSING_STEP = 100;

/** What was walked and cycled on a day. */
export interface StepsDay {
    steps: number;
    cyclingMinutes: number;
}

/** A day's total from Apple Health, as the iOS Shortcut sent it (#546). */
export interface HealthStepsDay {
    /** The day in the phone's time zone, as 'YYYY-MM-DD'. */
    date: string;
    steps: number;
}

/** A day without any. */
export const NO_STEPS: Readonly<StepsDay> = { steps: 0, cyclingMinutes: 0 };

/** How far a day is towards the goal. */
export interface StepsProgress {
    /** The shares of the goal that were walked and cycled, together at most 1. */
    walked: number;
    cycled: number;
    isReached: boolean;
    /** What is missing, either as steps or as minutes of easy cycling; 0 once the goal is reached. */
    missingSteps: number;
    missingMinutes: number;
}

const readCount = (value: unknown, max: number): number =>
    (typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(0, Math.round(value))) : 0);

/**
 * Reads what a day's tracking data holds about steps.
 * @param stored - The day's tracking data, possibly nothing
 * @returns The steps and minutes, 0 for whatever is missing or nonsense
 */
export const readStepsDay = (stored: { steps?: unknown; cyclingMinutes?: unknown } | undefined): StepsDay =>
    ({ steps: readCount(stored?.steps, MAX_STEPS), cyclingMinutes: readCount(stored?.cyclingMinutes, MAX_CYCLING_MINUTES) });

/**
 * What a day's total from Apple Health changes about the day (ADR 0074): the higher number counts, as the phone misses
 * steps while it is not carried. The day remembers the highest total it took note of (`healthSteps`), and only a higher
 * one is looked at again, so a number lowered by hand stays until more was walked.
 * @param stored - The day's tracking data, possibly nothing
 * @param total - The day's total from Apple Health
 * @returns The fields to change, or null when the total says nothing new
 */
export const takeHealthSteps = (
    stored: { steps?: unknown; healthSteps?: unknown } | undefined, total: number,
): { steps: number; healthSteps: number } | null => {
    const healthSteps = readCount(total, MAX_STEPS);
    if (healthSteps <= readCount(stored?.healthSteps, MAX_STEPS)) return null;
    return { steps: Math.max(readCount(stored?.steps, MAX_STEPS), healthSteps), healthSteps };
};

/**
 * Makes a stored steps goal safe to use.
 * @param stored - Whatever was stored
 * @returns The goal within {@link STEPS_GOAL_LIMITS}, the default one when there is none
 */
export const normalizeStepsGoal = (stored: unknown): number =>
    (typeof stored === 'number' && Number.isFinite(stored) ? Math.min(STEPS_GOAL_LIMITS.max, Math.max(STEPS_GOAL_LIMITS.min, Math.round(stored))) : DEFAULT_STEPS_GOAL);

/**
 * How far a day is towards the steps goal, with cycling in place of steps.
 * @param day - What was walked and cycled
 * @param goal - The goal in steps
 * @returns The shares, and what is missing in steps and in minutes of easy cycling
 */
export const stepsProgress = ({ steps, cyclingMinutes }: StepsDay, goal: number): StepsProgress => {
    const cycledSteps = (cyclingMinutes * THOUSAND) / CYCLING_MINUTES_PER_1000_STEPS;
    const missing = Math.max(0, goal - steps - cycledSteps);
    const walked = Math.min(1, steps / goal);
    // Rounded up, so that who does what is said has reached the goal.
    const missingSteps = Math.ceil(missing / MISSING_STEP) * MISSING_STEP;
    return {
        walked,
        cycled: Math.min(1 - walked, cycledSteps / goal),
        isReached: missing === 0,
        missingSteps,
        missingMinutes: Math.ceil((missingSteps * CYCLING_MINUTES_PER_1000_STEPS) / THOUSAND),
    };
};

/**
 * Reads a typed whole number, with or without separators for the thousands.
 * @param text - What was typed
 * @param max - The largest number that makes sense
 * @returns The number, 0 for an empty field, or null when it is none
 */
export const parseCount = (text: string, max: number): number | null => {
    const digits = text.trim().replace(/[.,'’\s](?=\d{3}(\D|$))/g, '');
    if (digits === '') return 0;
    return /^\d+$/.test(digits) && Number(digits) <= max ? Number(digits) : null;
};
