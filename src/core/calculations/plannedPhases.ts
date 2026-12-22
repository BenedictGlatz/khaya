/**
 * The goal phases planned after the current one (#333, ADR 0034): which phase
 * for how many weeks, one after the other. Only their order and length are
 * stored, so their dates always follow from the end of the current phase.
 */
import { normalizeGoalPhase } from './calculations';
import type { GoalPhase, RawProfileSettings } from './calculations';
import { addDays, toLocalISODate } from '@core/utils/dates';
import type { ISODate } from '@core/storage/types';

/** A phase planned after the current one. */
export interface PlannedPhase {
    phase: GoalPhase;
    weeks: number;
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
        const { phase, weeks } = entry as { phase?: unknown; weeks?: unknown };
        if (typeof phase !== 'string' || normalizeGoalPhase(phase) !== phase || typeof weeks !== 'number' || !Number.isFinite(weeks)) continue;
        planned.push({ phase: normalizeGoalPhase(phase), weeks: Math.min(PLANNED_WEEKS_LIMITS.max, Math.max(PLANNED_WEEKS_LIMITS.min, Math.round(weeks))) });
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

/** What starting a planned phase changes in the profile settings. */
export interface StartedPhase {
    /** Its first and last day. */
    start: ISODate;
    end: ISODate;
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
    return { start: toLocalISODate(today), end: toLocalISODate(addDays(today, first.weeks * DAYS_PER_WEEK - 1)), plannedPhases: rest };
};
