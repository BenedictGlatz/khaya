/**
 * The goal phases planned after the current one (#333, ADR 0034): which phase
 * for how many weeks, one after the other. Only their order and length are
 * stored, so their dates always follow from the end of the current phase.
 */
import { normalizeGoalPhase } from './calculations';
import type { GoalPhase, RawProfileSettings } from './calculations';
import { normalizePhaseGoal } from './ownGoal';
import type { PhaseGoal } from './ownGoal';
import { addDays, toLocalISODate } from '@core/utils/dates';
import type { ISODate } from '@core/storage/types';

/** A phase planned after the current one. */
export interface PlannedPhase {
    phase: GoalPhase;
    weeks: number;
    /** Its own goal (#611); left out, it goes by the general percentage. */
    goal?: PhaseGoal;
}

/** The shortest and longest planned phase, in weeks. */
export const PLANNED_WEEKS_LIMITS = { min: 1, max: 52 } as const;
/** How long a planned phase is at first, as a new phase's twelve weeks. */
export const DEFAULT_PLANNED_WEEKS = 12;
/** The most phases planned ahead. */
export const MAX_PLANNED_PHASES = 6;
const DAYS_PER_WEEK = 7;

/**
 * Makes the stored plan safe to use.
 * @param stored - Whatever is stored, possibly nothing
 * @returns The planned phases, in order
 */
export const normalizePlannedPhases = (stored: unknown): PlannedPhase[] => {
    if (!Array.isArray(stored)) return [];
    const planned: PlannedPhase[] = [];
    for (const entry of stored as unknown[]) {
        if (typeof entry !== 'object' || entry === null || planned.length >= MAX_PLANNED_PHASES) continue;
        const { phase, weeks, goal: storedGoal } = entry as { phase?: unknown; weeks?: unknown; goal?: unknown };
        if (typeof phase !== 'string' || normalizeGoalPhase(phase) !== phase || typeof weeks !== 'number' || !Number.isFinite(weeks)) continue;
        const goal = normalizePhaseGoal(storedGoal, normalizeGoalPhase(phase));
        planned.push({
            phase: normalizeGoalPhase(phase),
            weeks: Math.min(PLANNED_WEEKS_LIMITS.max, Math.max(PLANNED_WEEKS_LIMITS.min, Math.round(weeks))),
            ...(goal ? { goal } : {}),
        });
    }
    return planned;
};

/** A planned phase with its days. */
export interface DatedPhase extends PlannedPhase {
    start: Date;
    /** Its last day. */
    end: Date;
}

/**
 * The days of the planned phases: each starts the day after the one before
 * ends; the first after the current phase, or today when that is over.
 * @param planned - The planned phases, in order
 * @param currentEnd - The last day of the current phase
 * @param today - The current date
 * @returns The phases with their first and last days
 */
export const datePlannedPhases = (planned: readonly PlannedPhase[], currentEnd: Date, today: Date): DatedPhase[] => {
    let start = toLocalISODate(currentEnd) < toLocalISODate(today) ? today : addDays(currentEnd, 1);
    return planned.map(entry => {
        const dated = { ...entry, start, end: addDays(start, entry.weeks * DAYS_PER_WEEK - 1) };
        start = addDays(dated.end, 1);
        return dated;
    });
};

/** A phase as the weight chart marks it: the current one or a planned one. */
export interface PhaseSpan {
    phase: GoalPhase;
    /** Its first day, or null when none is stored. */
    start: ISODate | null;
    /** Its last day, or null for a phase that is over with nothing planned after it: it goes on. */
    end: ISODate | null;
}

/** What {@link phaseSpans} works from. */
export interface PhaseSpansInput {
    phase: GoalPhase;
    /** The stored first day of the current phase, or null. */
    start: Date | null;
    /** The last day of the current phase. */
    end: Date;
    planned: readonly DatedPhase[];
    today: Date;
}

/**
 * The current phase and the planned ones with their days, without a gap. A phase that ran past its
 * end goes on until the next one starts, which is today at the earliest, as in the forecast.
 * @param input - The current phase, the plan and today
 * @returns The phases, the current one first
 */
export const phaseSpans = ({ phase, start, end, planned, today }: PhaseSpansInput): PhaseSpan[] => {
    const next = planned[0];
    const isOver = toLocalISODate(end) < toLocalISODate(today);
    let currentEnd: ISODate | null = toLocalISODate(end);
    if (isOver) currentEnd = next ? toLocalISODate(addDays(next.start, -1)) : null;
    return [
        { phase, start: start ? toLocalISODate(start) : null, end: currentEnd },
        ...planned.map(entry => ({ phase: entry.phase, start: toLocalISODate(entry.start), end: toLocalISODate(entry.end) })),
    ];
};

/** What starting a planned phase changes in the profile settings. */
export interface StartedPhase {
    /** Its first and last day. */
    start: ISODate;
    end: ISODate;
    /** Its own goal, or null. */
    goal: PhaseGoal | null;
    /** The plan without it. */
    plannedPhases: PlannedPhase[];
}

/**
 * Switching to the phase planned next starts it: it runs from today for its
 * planned weeks and leaves the plan.
 * @param settings - The stored profile settings
 * @param next - The phase switched to
 * @param today - The current date
 * @returns Its days and the remaining plan, or null when another phase is planned next or it already runs
 */
export const startPlannedPhase = (settings: RawProfileSettings | null | undefined, next: GoalPhase, today: Date): StartedPhase | null => {
    const [first, ...rest] = normalizePlannedPhases(settings?.plannedPhases);
    if (!first || first.phase !== next || normalizeGoalPhase(settings?.goalPhase) === next) return null;
    return { start: toLocalISODate(today), end: toLocalISODate(addDays(today, first.weeks * DAYS_PER_WEEK - 1)), goal: first.goal ?? null, plannedPhases: rest };
};
