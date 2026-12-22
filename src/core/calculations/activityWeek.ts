// Different activity hours on different weekdays (#401, ADR 0038): each weekday is a normal, a training
// or a rest day, each kind with hours of its own. Pure, shared by the app and the MCP server.
import type { ActivityHours } from './calculations';
import type { ISODate, UserProfile } from '@core/storage/types';
import { weekdayOf } from '@core/utils/weekdays';

const HOURS_PER_DAY = 24;
// Floating-point slack when comparing a day's hours with 24.
const HOURS_TOLERANCE = 0.001;
const DAYS_IN_WEEK = 7;
const ACTIVITY_NAMES = ['sleep', 'sitLie', 'sit', 'sitWalk', 'walkStand', 'stressful'] as const satisfies readonly (keyof ActivityHours)[];

/** The kinds of day, in the order the app offers them. */
export const DAY_TYPES = ['normal', 'training', 'rest'] as const;

/** A kind of day; `normal` has the profile's own activity hours. */
export type DayType = typeof DAY_TYPES[number];

/** The kind of each weekday, and the hours of those that are not normal. */
export interface ActivityWeek {
    /** Switched off, every day counts as normal and the rest is only remembered. */
    on: boolean;
    training: ActivityHours;
    rest: ActivityHours;
    /** The kind of each weekday, from Sunday (0) to Saturday (6). */
    days: DayType[];
}

/** A day whose target is asked for: its date, and the kind the user made it, if they did. */
export interface TargetDay {
    date: ISODate;
    /** Wins over the weekday's kind, such as a training left out. */
    chosen?: DayType | null;
}

/**
 * Reads a stored kind of day.
 * @param value - Whatever was stored
 * @returns The kind, or null for anything else
 */
export const readDayType = (value: unknown): DayType | null => DAY_TYPES.find(type => type === value) ?? null;

// Stored hours that make up a whole day, or null.
const readHours = (stored: unknown): ActivityHours | null => {
    if (typeof stored !== 'object' || stored === null) return null;
    const hours: ActivityHours = { sleep: 0, sitLie: 0, sit: 0, sitWalk: 0, walkStand: 0, stressful: 0 };
    let total = 0;
    for (const name of ACTIVITY_NAMES) {
        const value = (stored as Record<string, unknown>)[name];
        if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return null;
        hours[name] = value;
        total += value;
    }
    return Math.abs(total - HOURS_PER_DAY) <= HOURS_TOLERANCE ? hours : null;
};

/**
 * Makes a stored activity week safe to use.
 * @param stored - Whatever the profile's settings hold
 * @returns The week, or null when none is stored or its hours do not make up whole days
 */
export const readActivityWeek = (stored: unknown): ActivityWeek | null => {
    if (typeof stored !== 'object' || stored === null) return null;
    const { on, training, rest, days } = stored as Record<string, unknown>;
    const trainingHours = readHours(training);
    const restHours = readHours(rest);
    if (!trainingHours || !restHours) return null;
    const kinds: DayType[] = [];
    for (let weekday = 0; weekday < DAYS_IN_WEEK; weekday++) {
        kinds.push(readDayType(Array.isArray(days) ? days[weekday] : null) ?? 'normal');
    }
    return { on: on === true, training: trainingHours, rest: restHours, days: kinds };
};

/**
 * The activity week in use.
 * @param profile - The stored profile, or null before setup
 * @returns The week, or null while every day is the same
 */
export const activeActivityWeek = (profile: UserProfile | null): ActivityWeek | null => {
    const week = readActivityWeek(profile?.settings?.activityWeek);
    return week?.on ? week : null;
};

/**
 * The kind of a day.
 * @param week - The activity week, or null while every day is the same
 * @param day - The day
 * @returns What the user made of it, else its weekday's kind
 */
export const dayTypeOn = (week: ActivityWeek | null, day: TargetDay): DayType =>
    (week ? day.chosen ?? week.days[weekdayOf(day.date)] ?? 'normal' : 'normal');

/**
 * The activity hours to work a target out from.
 * @param profile - The stored profile
 * @param day - The day, or null for the average day of the week, as forecasts and previews use it
 * @returns The hours of the six activities; null when the profile has none
 */
export const activityHoursFor = (profile: UserProfile, day: TargetDay | null): ActivityHours | null => {
    const week = activeActivityWeek(profile);
    const normal = profile.activities;
    if (!week || !normal) return normal;
    const hoursOf = (type: DayType): ActivityHours => (type === 'normal' ? normal : week[type]);
    if (day) return hoursOf(dayTypeOn(week, day));

    const average: ActivityHours = { sleep: 0, sitLie: 0, sit: 0, sitWalk: 0, walkStand: 0, stressful: 0 };
    for (const type of week.days) {
        for (const name of ACTIVITY_NAMES) average[name] += hoursOf(type)[name] / DAYS_IN_WEEK;
    }
    return average;
};
