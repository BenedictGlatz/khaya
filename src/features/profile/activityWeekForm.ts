// The weekdays' part of the profile form (#401), free of React: hours as typed for training and
// rest days, and which weekday is which.
import { readActivityWeek } from '@core/calculations';
import type { ActivityHours, ActivityWeek, DayType, RawProfileSettings } from '@core/calculations';
import { ACTIVITY_KEYS } from './profileForm';
import type { ActivityKey } from './profileForm';

const DAYS_IN_WEEK = 7;
// What a training day is suggested to have more of than a normal one, in hours.
const SUGGESTED_TRAINING_HOURS = 1;
// The sitting activities, which a suggestion takes the training's time from and gives it back to.
const SITTING_KEYS = ['sit', 'sitLie', 'sitWalk'] as const;

/** Six activities' hours as typed. */
export type ActivityTexts = Record<ActivityKey, string>;

/** The weekdays as the form holds them. */
export interface ActivityWeekForm {
    on: boolean;
    training: ActivityTexts;
    rest: ActivityTexts;
    /** The kind of each weekday, from Sunday (0) to Saturday (6). */
    days: DayType[];
}

const toTexts = (hours: ActivityHours): ActivityTexts => {
    const texts: ActivityTexts = { sleep: '', sitLie: '', sit: '', sitWalk: '', walkStand: '', stressful: '' };
    for (const key of ACTIVITY_KEYS) texts[key] = String(hours[key]);
    return texts;
};

/**
 * Six activity fields as numbers; an empty or invalid one counts as 0.
 * @param texts - The hours as typed
 * @returns The hours
 */
export const toActivityHours = (texts: ActivityTexts): ActivityHours => {
    const hours: ActivityHours = { sleep: 0, sitLie: 0, sit: 0, sitWalk: 0, walkStand: 0, stressful: 0 };
    for (const key of ACTIVITY_KEYS) hours[key] = parseFloat(texts[key]) || 0;
    return hours;
};

/**
 * The weekdays filled from the stored settings.
 * @param settings - The profile's stored settings
 * @returns The form's weekdays, or null when they were never set up
 */
export const toActivityWeekForm = (settings: RawProfileSettings | null | undefined): ActivityWeekForm | null => {
    const week = readActivityWeek(settings?.activityWeek);
    return week && { ...week, training: toTexts(week.training), rest: toTexts(week.rest) };
};

/**
 * The weekdays as they are stored.
 * @param form - The form's weekdays
 * @returns The activity week
 */
export const toActivityWeek = (form: ActivityWeekForm): ActivityWeek =>
    ({ ...form, training: toActivityHours(form.training), rest: toActivityHours(form.rest) });

// Moves hours from one activity to another, as many as there are.
const moveHours = (hours: ActivityHours, from: ActivityKey, to: ActivityKey, amount: number): ActivityHours => {
    const moved = Math.min(amount, hours[from]);
    return { ...hours, [from]: hours[from] - moved, [to]: hours[to] + moved };
};

/**
 * Switches the different weekdays on or off. The first time it suggests hours from the normal day:
 * a training day with an hour of sitting made strenuous, a rest day with the strenuous hours sat.
 * @param form - The weekdays so far, or null when never set up
 * @param on - Whether the weekdays differ
 * @param normal - The normal day's hours as typed
 * @returns The new weekdays
 */
export const switchActivityWeek = (form: ActivityWeekForm | null, on: boolean, normal: ActivityTexts): ActivityWeekForm => {
    if (form) return { ...form, on };
    const hours = toActivityHours(normal);
    let mostSat: typeof SITTING_KEYS[number] = SITTING_KEYS[0];
    for (const key of SITTING_KEYS) {
        if (hours[key] > hours[mostSat]) mostSat = key;
    }
    return {
        on,
        training: toTexts(moveHours(hours, mostSat, 'stressful', SUGGESTED_TRAINING_HOURS)),
        rest: toTexts(moveHours(hours, 'stressful', mostSat, hours.stressful)),
        days: Array.from({ length: DAYS_IN_WEEK }, () => 'normal'),
    };
};

/**
 * One tap on a weekday while a kind of day is edited: the weekday becomes that kind, or normal again.
 * @param form - The weekdays
 * @param weekday - The weekday tapped, 0 = Sunday
 * @param type - The kind being edited
 * @returns The new weekdays
 */
export const assignWeekday = (form: ActivityWeekForm, weekday: number, type: DayType): ActivityWeekForm =>
    ({ ...form, days: form.days.map((kind, day) => (day !== weekday ? kind : kind === type ? 'normal' : type)) });
