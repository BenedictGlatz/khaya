/**
 * The targets a day had (ADR 0058): kept day by day, so that looking back a day in a cut is not
 * judged by today's bulk.
 */
import type { ISODate, UserProfile } from '@core/storage/types';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import type { RhythmDays } from '@core/training/rhythmDays';
import type { DayActivity } from './activityWeek';
import { DEFAULT_GOAL_PHASE, normalizeProfileSettings } from './calculations';
import type { GoalPhase } from './calculations';
import { dailyTargets, profileTdee } from './dailyTargets';
import type { DailyTargets } from './dailyTargets';

/** A day's targets, and the phase they were for. */
export interface DayTargets extends DailyTargets {
    phase: GoalPhase;
}

/** The kept targets by day. */
export type KeptTargets = Readonly<Partial<Record<ISODate, DayTargets>>>;

const GOAL_PHASES: readonly unknown[] = ['bulk', 'cut', 'maintenance'] satisfies GoalPhase[];

const isAmount = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0;

/**
 * Makes one stored record safe to use.
 * @param stored - Whatever was stored
 * @returns The day's targets, or null when they cannot be read
 */
export const readDayTargets = (stored: unknown): DayTargets | null => {
    if (typeof stored !== 'object' || stored === null) return null;
    const { calories, protein, carbs, fat, phase } = stored as Record<string, unknown>;
    if (!isAmount(calories) || !isAmount(protein) || !isAmount(carbs) || !isAmount(fat)) return null;
    return { calories, protein, carbs, fat, phase: GOAL_PHASES.includes(phase) ? (phase as GoalPhase) : DEFAULT_GOAL_PHASE };
};

const sameTargets = (one: DayTargets | undefined, other: DayTargets): boolean =>
    one !== undefined && one.calories === other.calories && one.protein === other.protein
    && one.carbs === other.carbs && one.fat === other.fat && one.phase === other.phase;

/** What the targets are worked out from. */
export interface TargetSources {
    profile: UserProfile | null;
    weight: number | null;
    bodyFat: number | null;
    /** What the user changed about days' activity. */
    activities: Partial<Record<ISODate, DayActivity>>;
    /** The days of the training plan's rhythm (ADR 0060), or null without one. */
    rhythm?: RhythmDays | null;
    /** The profile as it was on a day, for a phase that started while the app was closed; left out, it is the same on all. */
    profileOn?: (date: ISODate) => UserProfile | null;
}

/**
 * The records to write now: today's, as long as it changes, and those of the days since the last
 * record on which the app was not opened. A past day's record is never changed, and days before the
 * first record get none, since nobody knows what their targets were.
 * @param kept - What is kept already
 * @param today - Today
 * @param sources - What the targets are worked out from
 * @returns The new and changed records; none while the profile is not complete enough for real targets
 */
export const targetsToKeep = (kept: KeptTargets, today: ISODate, sources: TargetSources): Record<ISODate, DayTargets> => {
    const { profile, weight, bodyFat, activities, rhythm, profileOn = () => profile } = sources;
    if (profileTdee(profile, weight, bodyFat) <= 0) return {};
    const targetsOn = (date: ISODate): DayTargets => {
        const then = profileOn(date);
        const phase = normalizeProfileSettings(then?.settings).goalPhase;
        return { ...dailyTargets(then, weight, phase, bodyFat, { date, planned: rhythm?.typeOn(date), ...activities[date] }), phase };
    };

    const records: Record<ISODate, DayTargets> = {};
    const lastKept = Object.keys(kept).filter(date => date < today).sort().pop();
    if (lastKept !== undefined) {
        let date = toLocalISODate(addDays(fromLocalISODate(lastKept), 1));
        while (date < today) {
            records[date] = targetsOn(date);
            date = toLocalISODate(addDays(fromLocalISODate(date), 1));
        }
    }
    const todays = targetsOn(today);
    if (!sameTargets(kept[today], todays)) records[today] = todays;
    return records;
};
