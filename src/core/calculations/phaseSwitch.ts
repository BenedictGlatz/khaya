/**
 * What changes in the profile settings when the phase or its goal changes, so that the app and Claude's `set_phase` do the
 * same. Pure: dates are calendar days, which each caller stores in its own form.
 */
import { normalizeGoalPhase } from './calculations';
import type { GoalPhase, RawProfileSettings } from './calculations';
import { goalSetToday, runningPhaseGoal } from './ownGoal';
import type { PhaseGoal, RunningPhaseGoal } from './ownGoal';
import { normalizePlannedPhases } from './plannedPhases';
import type { PlannedPhase } from './plannedPhases';
import { normalizeSmartTracker, resetTrackerChange } from './smartTracker';
import type { SmartTrackerSettings } from './smartTracker';
import type { ISODate } from '@core/storage/types';
import { DAYS_PER_WEEK } from '@core/constants';
import { addDays, toLocalISODate } from '@core/utils/dates';

/** The settings a switch or a new goal changes; what stays as it is, is left out. */
export interface PhaseSettingsChange {
    goalPhase?: GoalPhase;
    plannedPhases?: PlannedPhase[];
    phaseGoal?: RunningPhaseGoal | null;
    smartTracker?: SmartTrackerSettings;
    refeedDays?: ISODate[];
}

/** What {@link switchPhase} gives. */
export interface PhaseSwitch {
    changes: PhaseSettingsChange;
    /** The first and last day of a phase that was planned next; null for another one, which keeps the dates. */
    dates: { start: ISODate; end: ISODate } | null;
}

// Without an own goal before or after there is nothing to write.
const goalChange = (settings: RawProfileSettings | null | undefined, goal: RunningPhaseGoal | null): PhaseSettingsChange =>
    (goal || settings?.phaseGoal !== undefined ? { phaseGoal: goal } : {});

// The smart target's change belonged to the calories before (#316).
const trackerReset = (settings: RawProfileSettings | null | undefined): PhaseSettingsChange =>
    (settings?.smartTracker === undefined ? {} : { smartTracker: resetTrackerChange(normalizeSmartTracker(settings.smartTracker)) });

// What goes with the phase before: the smart target's change, and the refeed days, which expire with their cut (#446).
const leftBehind = (settings: RawProfileSettings | null | undefined): PhaseSettingsChange =>
    ({ ...trackerReset(settings), ...(settings?.refeedDays === undefined ? {} : { refeedDays: [] }) });

/**
 * A planned phase starting on a day, for its weeks and with its goal, in place of the one before.
 * @param settings - The stored profile settings
 * @param planned - The phase
 * @param rest - The plan without it
 * @param start - Its first day
 * @param weight - The weight it starts at, in kg, or null when unknown
 * @returns What to store, and its first and last day
 */
export const phaseStarted = (
    settings: RawProfileSettings | null | undefined, planned: PlannedPhase, rest: PlannedPhase[], start: Date, weight: number | null,
): { changes: PhaseSettingsChange; dates: { start: ISODate; end: ISODate } } => ({
    changes: {
        goalPhase: planned.phase,
        ...leftBehind(settings),
        plannedPhases: rest,
        ...goalChange(settings, goalSetToday(planned.phase, planned.goal ?? null, start, weight)),
    },
    dates: { start: toLocalISODate(start), end: toLocalISODate(addDays(start, planned.weeks * DAYS_PER_WEEK - 1)) },
});

/**
 * Switching to a phase. The one planned next starts today, with its weeks and its goal, and leaves the plan (#333). The
 * goal, the smart target's change and the refeed days of the phase before go with it.
 * @param settings - The stored profile settings
 * @param next - The phase switched to
 * @param today - The current date
 * @param weight - The weight the phase starts at, in kg, or null when unknown
 * @returns What to store; for the phase that runs already, nothing but its name
 */
export const switchPhase = (settings: RawProfileSettings | null | undefined, next: GoalPhase, today: Date, weight: number | null): PhaseSwitch => {
    if (normalizeGoalPhase(settings?.goalPhase) === next) return { changes: { goalPhase: next }, dates: null };
    const [first, ...rest] = normalizePlannedPhases(settings?.plannedPhases);
    if (first?.phase === next) return phaseStarted(settings, first, rest, today, weight);
    return { changes: { goalPhase: next, ...leftBehind(settings), ...goalChange(settings, goalSetToday(next, null, today, weight)) }, dates: null };
};

/**
 * Giving the running phase a goal, or with null the general percentage again. It counts from today.
 * @param settings - The stored profile settings
 * @param goal - The goal, or null
 * @param today - The current date
 * @param weight - The weight it starts from, in kg, or null when unknown
 * @returns What to store; nothing when the calories stay as they were
 */
export const changePhaseGoal = (settings: RawProfileSettings | null | undefined, goal: PhaseGoal | null, today: Date, weight: number | null): PhaseSettingsChange => {
    const current = runningPhaseGoal(settings)?.goal ?? null;
    // The same calories as before: the smart target goes on with what it has learned.
    const isSame = goal === null ? current === null : goal.kind === 'percent' && current?.kind === 'percent' && goal.percent === current.percent;
    if (isSame) return {};
    return { ...trackerReset(settings), ...goalChange(settings, goalSetToday(normalizeGoalPhase(settings?.goalPhase), goal, today, weight)) };
};

/**
 * Moving the end of the running phase: a goal weight stays and is headed for anew from today, so the calories follow.
 * @param settings - The stored profile settings
 * @param today - The current date
 * @param weight - The current weight in kg, or null when unknown
 * @returns What to store beside the new end; nothing for a phase without a goal weight
 */
export const phaseEndMoved = (settings: RawProfileSettings | null | undefined, today: Date, weight: number | null): PhaseSettingsChange => {
    const running = runningPhaseGoal(settings);
    return running?.goal.kind === 'weight' ? changePhaseGoal(settings, running.goal, today, weight ?? running.from.weight) : {};
};
