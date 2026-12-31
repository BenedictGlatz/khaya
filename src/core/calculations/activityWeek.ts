// Different activity hours on different weekdays (#401, ADR 0038): each weekday is a normal, a training
// or a rest day, each kind with hours of its own. Pure, shared by the app and the MCP server.
import type { ActivityHours } from './calculations';
import type { ISODate, UserProfile } from '@core/storage/types';
import { weekdayOf } from '@core/utils/weekdays';

const HOURS_PER_DAY = 24;
// Floating-point slack when comparing a day's hours with 24.
const HOURS_TOLERANCE = 0.001;
const DAYS_IN_WEEK = 7;
/** The six activities a day's hours are split into. */
export const ACTIVITY_NAMES = ['sleep', 'sitLie', 'sit', 'sitWalk', 'walkStand', 'stressful'] as const satisfies readonly (keyof ActivityHours)[];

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

/** What the user changed about a day's activity, each null while it follows the profile. */
export interface DayActivity {
    /** The kind of day, wins over the weekday's kind, such as a training left out. */
    type?: DayType | null;
    /** The day's own hours, win over those of its kind (#420). */
    hours?: ActivityHours | null;
}

/** A day whose target is asked for: its date, and what the user changed about it. */
export interface TargetDay extends DayActivity {
    date: ISODate;
    /** What the training plan's rhythm makes of it, instead of its weekday (ADR 0060). */
    planned?: DayType | null;
}

/** The average day of a training rhythm, whose days are training or rest days. */
export interface AverageDay {
    /** The share of training days, from 0 to 1. */
    trainingShare: number;
}

/**
 * Reads a stored kind of day.
 * @param value - Whatever was stored
 * @returns The kind, or null for anything else
 */
export const readDayType = (value: unknown): DayType | null => DAY_TYPES.find(type => type === value) ?? null;

/**
 * Reads stored activity hours.
 * @param stored - Whatever was stored
 * @returns The hours, or null when they do not make up a whole day
 */
export const readActivityHours = (stored: unknown): ActivityHours | null => {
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
    const trainingHours = readActivityHours(training);
    const restHours = readActivityHours(rest);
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
 * @returns What the user made of it, else what the rhythm does, else its weekday's kind
 */
export const dayTypeOn = (week: ActivityWeek | null, day: TargetDay): DayType =>
    (week ? day.type ?? day.planned ?? week.days[weekdayOf(day.date)] ?? 'normal' : 'normal');

/**
 * The activity hours to work a target out from.
 * @param profile - The stored profile
 * @param day - The day; for forecasts and previews the average day of a rhythm, or null for that of the week
 * @returns The hours of the six activities; null when the profile has none
 */
export const activityHoursFor = (profile: UserProfile, day: TargetDay | AverageDay | null): ActivityHours | null => {
    const week = activeActivityWeek(profile);
    if (day && 'date' in day && day.hours) return day.hours;
    const normal = profile.activities;
    if (!week || !normal) return normal;
    const hoursOf = (type: DayType): ActivityHours => (type === 'normal' ? normal : week[type]);
    if (day && 'date' in day) return hoursOf(dayTypeOn(week, day));

    const average: ActivityHours = { sleep: 0, sitLie: 0, sit: 0, sitWalk: 0, walkStand: 0, stressful: 0 };
    if (day) {
        for (const name of ACTIVITY_NAMES) average[name] = week.training[name] * day.trainingShare + week.rest[name] * (1 - day.trainingShare);
        return average;
    }
    for (const type of week.days) {
        for (const name of ACTIVITY_NAMES) average[name] += hoursOf(type)[name] / DAYS_IN_WEEK;
    }
    return average;
};

/** How far one tap on today's − or + moves an activity, in hours. */
export const DAY_ACTIVITY_STEP_HOURS = 0.5;
const SITTING_NAMES = ['sit', 'sitLie', 'sitWalk'] as const;

// Where the time for an activity comes from and goes to: the most of the other sitting, else, when there
// is none left to take, the most of any other activity.
const partnerOf = (hours: ActivityHours, name: keyof ActivityHours, takesTime: boolean): keyof ActivityHours | null => {
    const mostOf = (names: readonly (keyof ActivityHours)[]): keyof ActivityHours | null => {
        let most: keyof ActivityHours | null = null;
        for (const other of names) {
            if (other !== name && (most === null || hours[other] > hours[most])) most = other;
        }
        return most;
    };
    const sitting = mostOf(SITTING_NAMES);
    if (!takesTime || (sitting && hours[sitting] > 0)) return sitting;
    const any = mostOf(ACTIVITY_NAMES);
    return any && hours[any] > 0 ? any : null;
};

/**
 * Changes one activity of a day by a step (#420). The day stays 24 hours long: the time comes from
 * sitting, or goes there.
 * @param hours - The day's hours
 * @param name - The activity
 * @param direction - 1 for more of it, -1 for less
 * @returns The new hours, the same ones when there is nothing to move
 */
export const stepDayActivity = (hours: ActivityHours, name: keyof ActivityHours, direction: 1 | -1): ActivityHours => {
    const partner = partnerOf(hours, name, direction === 1);
    if (!partner) return hours;
    const moved = Math.min(DAY_ACTIVITY_STEP_HOURS, direction === 1 ? hours[partner] : hours[name]) * direction;
    return moved === 0 ? hours : { ...hours, [name]: hours[name] + moved, [partner]: hours[partner] - moved };
};

/**
 * A day's own hours when it becomes another kind of day (#500): what was done on top of the old kind is kept.
 * @param hours - The day's own hours
 * @param before - The hours of the kind it was
 * @param after - The hours of the kind it becomes
 * @returns The new hours, 24 in all
 */
export const carryOverHours = (hours: ActivityHours, before: ActivityHours, after: ActivityHours): ActivityHours => {
    const carried = { ...after };
    // What cannot be taken away, such as a shorter training from a day without one, comes off the longest other activity.
    let missing = 0;
    for (const name of ACTIVITY_NAMES) {
        const moved = after[name] + hours[name] - before[name];
        carried[name] = Math.max(0, moved);
        missing += Math.max(0, -moved);
    }
    for (const name of [...ACTIVITY_NAMES].sort((one, other) => carried[other] - carried[one])) {
        const taken = Math.min(missing, carried[name]);
        carried[name] -= taken;
        missing -= taken;
    }
    return carried;
};

/**
 * Whether two days are split into the same hours.
 * @param one - A day's hours
 * @param other - Another day's hours
 * @returns True when every activity takes as long
 */
export const sameActivityHours = (one: ActivityHours, other: ActivityHours): boolean =>
    ACTIVITY_NAMES.every(name => Math.abs(one[name] - other[name]) <= HOURS_TOLERANCE);

/**
 * A day made another kind of day. What was entered on top of the old kind is kept, and whatever is as
 * the profile has it is not remembered, so that it goes on following the profile.
 * @param profile - The stored profile
 * @param planned - The day as planned, without what the user changed
 * @param current - What the user changed about it so far
 * @param chosen - The new kind, or null for the planned one
 * @returns What to store about the day
 */
export const withDayType = (profile: UserProfile, planned: TargetDay, current: DayActivity, chosen: DayType | null): DayActivity => {
    const week = activeActivityWeek(profile);
    const plannedType = dayTypeOn(week, planned);
    const next = chosen ?? plannedType;
    const before = activityHoursFor(profile, { date: planned.date, type: dayTypeOn(week, { ...planned, ...current }) });
    const after = activityHoursFor(profile, { date: planned.date, type: next });
    const carried = current.hours && before && after ? carryOverHours(current.hours, before, after) : null;
    return { type: next === plannedType ? null : next, hours: carried && after && !sameActivityHours(carried, after) ? carried : null };
};

/**
 * A day with hours of its own; hours that are those of its kind are not remembered.
 * @param profile - The stored profile
 * @param planned - The day as planned, without what the user changed
 * @param current - What the user changed about it so far
 * @param hours - The day's hours, 24 in all
 * @returns What to store about the day
 */
export const withDayHours = (profile: UserProfile, planned: TargetDay, current: DayActivity, hours: ActivityHours): DayActivity => {
    const type = dayTypeOn(activeActivityWeek(profile), { ...planned, ...current });
    const usual = activityHoursFor(profile, { date: planned.date, type });
    return { type: current.type ?? null, hours: usual && sameActivityHours(hours, usual) ? null : hours };
};
