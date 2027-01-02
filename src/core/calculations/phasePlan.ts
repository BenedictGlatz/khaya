/**
 * The plan of the phases as the days pass (#637, ADR 0098): the next planned phase starts by itself the day after the
 * running one ends. It is worked out from what is stored, for any day, so nothing has to run at midnight, and every
 * device and Claude come to the same phase.
 */
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { phaseDateToStore, storedPhaseDay } from '@core/utils/phaseDates';
import type { ISODate, UserProfile, WeightHistory } from '@core/storage/types';
import type { RawProfileSettings } from './calculations';
import { steadyWeight } from './ownGoal';
import { phaseStarted } from './phaseSwitch';
import { normalizePlannedPhases } from './plannedPhases';
import type { PlannedPhase } from './plannedPhases';

const nextDay = (date: ISODate): ISODate => toLocalISODate(addDays(fromLocalISODate(date), 1));

/**
 * Whether a planned phase should have started by a day.
 * @param settings - The stored profile settings
 * @param date - The day
 * @returns True when the running phase is over by then and another is planned
 */
export const hasDuePhase = (settings: RawProfileSettings | null | undefined, date: ISODate): boolean => {
    const end = storedPhaseDay(settings?.phaseEndDate);
    return end !== null && end < date && normalizePlannedPhases(settings?.plannedPhases).length > 0;
};

// The weight a phase started at: that of the days before, else the last one known by then, else the one given at setup.
const weightAtStart = (profile: UserProfile, history: WeightHistory, start: ISODate): number | null => {
    const lastDay = Object.keys(history).filter(date => date <= start).sort().pop();
    return steadyWeight(history, start) ?? (lastDay === undefined ? undefined : history[lastDay]?.weight) ?? profile.weight ?? null;
};

/**
 * The profile as it is on a day: with every planned phase started whose turn has come by then.
 * @param profile - The stored profile
 * @param date - The day, also one to come
 * @param history - Every weigh-in, by date; a phase's goal starts from the weight then
 * @returns The profile with that day's phase, its dates and the rest of the plan; the same object when nothing has started
 */
export const profileOnDay = (profile: UserProfile, date: ISODate, history: WeightHistory): UserProfile => {
    let { settings } = profile;
    while (hasDuePhase(settings, date)) {
        const [next, ...rest] = normalizePlannedPhases(settings.plannedPhases);
        const end = storedPhaseDay(settings.phaseEndDate);
        if (!next || end === null) break;
        const start = nextDay(end);
        const { changes, dates } = phaseStarted(settings, next, rest, fromLocalISODate(start), weightAtStart(profile, history, start));
        settings = { ...settings, ...changes, phaseStartDate: phaseDateToStore(dates.start), phaseEndDate: phaseDateToStore(dates.end) };
    }
    return settings === profile.settings ? profile : { ...profile, settings };
};

/** What planning phases changes in the settings: the plan, and the running phase's last day where that was open. */
export interface PlanChange {
    changes: { plannedPhases: PlannedPhase[] };
    dates: { end?: Date };
}

/**
 * Changing the phases to come. A phase that ran past its end has gone on until now, so its last day becomes yesterday and the
 * first planned one starts today, not weeks ago. One without a stored end gets the one it is shown with, or it would never come.
 * @param settings - The stored profile settings
 * @param planned - The phases to come, in order
 * @param range - The running phase's days, as shown
 * @param today - The current date
 * @returns What to store
 */
export const changePlan = (
    settings: RawProfileSettings | null | undefined, planned: PlannedPhase[], range: { start: Date; end: Date }, today: Date,
): PlanChange => {
    const changes = { plannedPhases: planned };
    if (planned.length === 0) return { changes, dates: {} };
    if (storedPhaseDay(settings?.phaseEndDate) === null) return { changes, dates: { end: range.end } };
    return { changes, dates: toLocalISODate(range.end) < toLocalISODate(today) ? { end: addDays(today, -1) } : {} };
};
