/**
 * The profile form, free of React: the fields as typed, the defaults of a
 * first setup, the activity-hours total, and validation into what storage saves.
 */
import type { RawProfileSettings } from '@core/calculations';
import type { UserProfile, UserProfileInput } from '@core/storage/types';
import { toActivityHours, toActivityWeek, toActivityWeekForm } from './activityWeekForm';
import type { ActivityWeekForm } from './activityWeekForm';
import { DEFAULT_WEEK_START_DAY, parseBirthday, toLocalISODate, toWeekStartDay } from '@core/utils/dates';

/** Hours the six activity categories must add up to. */
export const HOURS_PER_DAY = 24;
// Floating-point slack when comparing the total with 24 (e.g. 7.5 + 16.5).
const HOURS_TOLERANCE = 0.001;

/** Genders the form offers; the calculations treat a stored 'D' like 'M'. */
export type FormGender = 'M' | 'F';

/** The six activity categories, in the order the form shows them. */
export const ACTIVITY_KEYS = ['sleep', 'sitLie', 'sit', 'sitWalk', 'walkStand', 'stressful'] as const;

/** One activity category. */
export type ActivityKey = typeof ACTIVITY_KEYS[number];

/** The form fields, exactly as typed. */
export interface ProfileFormValues {
    name: string;
    /** As 'YYYY-MM-DD' from the date picker, or empty. */
    birthday: string;
    gender: FormGender;
    height: string;
    /** Only asked on the first setup; later weights go to the weight history. */
    initialWeight: string;
    kcalAdjustment: string;
    gymCost: string;
    /**
     * The shopping day, which is also the first day of the planner week:
     * 0 = Sunday … 6 = Saturday. Stored as `settings.weekStartDay`, the value
     * the settings screen edits too.
     */
    weekStartDay: number;
    /** The hours of a day; of a normal one, when the weekdays differ. */
    activities: Record<ActivityKey, string>;
    /** When strength training began, 'YYYY-MM-DD'; null when never said. Stored as `settings.trainingSince`. */
    trainingSince: string | null;
    /** Training and rest days (#401); null when never set up. */
    activityWeek: ActivityWeekForm | null;
}

/** The form on a first setup: a typical office day that adds up to 24 hours. */
export const DEFAULT_PROFILE_FORM: ProfileFormValues = {
    name: '',
    birthday: '',
    gender: 'M',
    height: '',
    initialWeight: '',
    kcalAdjustment: '0',
    gymCost: '',
    weekStartDay: DEFAULT_WEEK_START_DAY,
    activities: { sleep: '8', sitLie: '0', sit: '9', sitWalk: '3', walkStand: '2', stressful: '2' },
    trainingSince: null,
    activityWeek: null,
};

// A stored birthday as 'YYYY-MM-DD'. Older versions stored what was typed
// ('DD.MM.YYYY'); that is converted, and text that is no date is kept as it is.
const toISOBirthday = (stored: string): string => {
    const birthday = parseBirthday(stored);
    return birthday ? toLocalISODate(birthday) : stored;
};

// A stored number as a form field, or the fallback when it is missing.
const numberField = (value: number | null | undefined, fallback: string): string =>
    value === null || value === undefined ? fallback : String(value);

/**
 * The form filled from a stored profile; missing values take the defaults.
 * @param profile - The stored profile
 * @returns The field values
 */
export const toProfileFormValues = (profile: UserProfile): ProfileFormValues => {
    const defaults = DEFAULT_PROFILE_FORM;
    const activities = { ...defaults.activities };
    for (const key of ACTIVITY_KEYS) {
        activities[key] = numberField(profile.activities?.[key], defaults.activities[key]);
    }
    return {
        name: profile.name ?? '',
        birthday: toISOBirthday(profile.birthday ?? ''),
        gender: profile.gender === 'F' ? 'F' : 'M',
        height: numberField(profile.height, ''),
        initialWeight: '',
        kcalAdjustment: numberField(profile.kcalAdjustment, defaults.kcalAdjustment),
        gymCost: numberField(profile.gymCost, ''),
        weekStartDay: toWeekStartDay(profile.settings?.weekStartDay),
        activities,
        trainingSince: typeof profile.settings?.trainingSince === 'string' ? profile.settings.trainingSince : null,
        activityWeek: toActivityWeekForm(profile.settings),
    };
};

/**
 * The sum of the six activity fields; empty or invalid fields count as 0.
 * @param activities - The activity fields as typed
 * @returns Total hours
 */
export const totalActivityHours = (activities: Record<ActivityKey, string>): number => {
    let total = 0;
    for (const key of ACTIVITY_KEYS) {
        total += parseFloat(activities[key]) || 0;
    }
    return total;
};

/**
 * Whether the activity hours make up exactly one day.
 * @param totalHours - The sum of the activity fields
 * @returns True for 24 hours
 */
export const isFullDay = (totalHours: number): boolean => Math.abs(totalHours - HOURS_PER_DAY) <= HOURS_TOLERANCE;

/** How far one tap on an activity's − or + moves it, in hours. */
export const ACTIVITY_STEP_HOURS = 1;

/**
 * One tap on an activity's − or +: an hour less or more, never below 0 or
 * above a whole day. Half hours typed in earlier stay half hours.
 * @param text - The activity's hours as stored in the form
 * @param direction - -1 for the minus button, 1 for the plus button
 * @returns The new hours, as the form stores them
 */
export const stepActivityHours = (text: string, direction: 1 | -1): string => {
    const hours = parseFloat(text) || 0;
    const next = Math.min(HOURS_PER_DAY, Math.max(0, hours + direction * ACTIVITY_STEP_HOURS));
    return String(next);
};

/** The first field that blocks saving, in the order the form shows them. */
export type ProfileFormProblem = 'missingName' | 'missingHeight' | 'missingWeight' | 'hoursNotFullDay';

/** What saving the form writes: the profile, and on a first setup the starting weight. */
export interface ProfileToSave {
    profile: UserProfileInput;
    /** Starting weight in kg for the weight history; null when not asked. */
    initialWeightKg: number | null;
}

/**
 * Validates the form and builds the profile to save.
 * @param values - The fields as typed
 * @param isFirstSetup - Whether no profile exists yet, so the starting weight is required
 * @param now - The time to stamp the profile with
 * @param storedSettings - The settings stored so far, kept as they are except for the week start
 * @returns The profile (and starting weight), or the first problem found
 */
export const validateProfileForm = (
    values: ProfileFormValues,
    isFirstSetup: boolean,
    now: Date,
    storedSettings: RawProfileSettings | null = null,
): ProfileToSave | { problem: ProfileFormProblem } => {
    const name = values.name.trim();
    if (!name) return { problem: 'missingName' };
    if (!values.height) return { problem: 'missingHeight' };
    if (isFirstSetup && !values.initialWeight) return { problem: 'missingWeight' };
    if (!isFullDay(totalActivityHours(values.activities))) return { problem: 'hoursNotFullDay' };

    const week = values.activityWeek;
    if (week?.on && ![week.training, week.rest].every(hours => isFullDay(totalActivityHours(hours)))) return { problem: 'hoursNotFullDay' };

    const timestamp = now.toISOString();
    return {
        profile: {
            name,
            birthday: toISOBirthday(values.birthday),
            gender: values.gender,
            height: parseFloat(values.height),
            kcalAdjustment: parseFloat(values.kcalAdjustment) || 0,
            gymCost: parseFloat(values.gymCost) || 0,
            // Saving replaces the whole settings object, so the other settings are carried over.
            settings: {
                ...storedSettings,
                weekStartDay: values.weekStartDay,
                ...(values.trainingSince ? { trainingSince: values.trainingSince } : {}),
                ...(week ? { activityWeek: toActivityWeek(week) } : {}),
            },
            activities: toActivityHours(values.activities),
            createdAt: timestamp,
            updatedAt: timestamp,
        },
        initialWeightKg: isFirstSetup ? parseFloat(values.initialWeight) : null,
    };
};
