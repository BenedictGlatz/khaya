// The nights' sleep (#530, ADR 0075). Pure, so the server, the storage and Start work it out alike.
import { MIN_NIGHTS_FOR_REGULARITY } from '@core/constants';

const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 1440;
// "23:10", "23.10", "2310" or "710": the colon is optional, as a phone's number pad has none.
const TYPED_TIME_PATTERN = /^(\d{1,2})[:.]?(\d{2})$/;
const CLOCK_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** One night: when it began and ended, as local clock times. It belongs to the day of waking up. */
export interface SleepNight {
    /** When the user fell asleep, as 'HH:MM'; later than `awake` when that was before midnight. */
    asleep: string;
    /** When they woke up, as 'HH:MM'. */
    awake: string;
    /** Minutes really asleep, without the waking phases; only when Apple Health told them apart. */
    minutes?: number;
}

/** A night from Apple Health, as the server put it together from the Shortcut's samples. */
export interface HealthSleepNight extends SleepNight {
    /** The day of waking up in the phone's time zone, as 'YYYY-MM-DD'. */
    date: string;
}

/** What is known about a day's night: what the user typed and what Apple Health says, kept apart. */
export interface SleepDay {
    typed: SleepNight | null;
    health: SleepNight | null;
}

/** A day without either. */
export const NO_SLEEP: Readonly<SleepDay> = { typed: null, health: null };

const clockMinutes = (time: string): number => Number(time.slice(0, 2)) * MINUTES_PER_HOUR + Number(time.slice(3));

// From one clock time to the next time the clock shows the other, so midnight in between does not matter.
const minutesBetween = (from: string, to: string): number =>
    (clockMinutes(to) - clockMinutes(from) + MINUTES_PER_DAY) % MINUTES_PER_DAY;

/**
 * Reads a stored or fetched night.
 * @param value - Whatever was stored
 * @returns The night, or null when a time is missing or both are the same
 */
export const readNight = (value: unknown): SleepNight | null => {
    if (typeof value !== 'object' || value === null) return null;
    const { asleep, awake, minutes } = value as Record<string, unknown>;
    const isTime = (time: unknown): time is string => typeof time === 'string' && CLOCK_TIME_PATTERN.test(time);
    if (!isTime(asleep) || !isTime(awake) || asleep === awake) return null;
    const hasMinutes = typeof minutes === 'number' && minutes > 0 && minutes <= MINUTES_PER_DAY;
    return { asleep, awake, ...(hasMinutes ? { minutes: Math.round(minutes) } : {}) };
};

/**
 * Reads what a day's tracking data holds about the night.
 * @param stored - The day's tracking data, possibly nothing
 * @returns The typed night and the one from Apple Health
 */
export const readSleepDay = (stored: { sleep?: unknown; healthSleep?: unknown } | undefined): SleepDay =>
    ({ typed: readNight(stored?.sleep), health: readNight(stored?.healthSleep) });

/**
 * The night that counts (ADR 0075): what was typed, otherwise what Apple Health says.
 * @param day - What is known about the day's night
 * @returns The night, or null when there is none
 */
export const nightOf = (day: SleepDay): SleepNight | null => day.typed ?? day.health;

/**
 * The night a passive sleep card takes for one nothing is known of (#566): from the usual bedtime on, for as long as is
 * recommended. It is never stored, and never shown as a length.
 * @param bedtime - The usual bedtime as 'HH:MM'
 * @param hours - How long the night is taken to be
 * @returns The night
 */
export const assumedNight = (bedtime: string, hours: number): SleepNight => {
    const awake = (clockMinutes(bedtime) + hours * MINUTES_PER_HOUR) % MINUTES_PER_DAY;
    const twoDigits = (value: number): string => String(value).padStart(2, '0');
    return { asleep: bedtime, awake: `${twoDigits(Math.floor(awake / MINUTES_PER_HOUR))}:${twoDigits(awake % MINUTES_PER_HOUR)}` };
};

/**
 * What a night from Apple Health changes about its day.
 * @param stored - The day's tracking data, possibly nothing
 * @param night - The night from Apple Health
 * @returns The field to change, or null when the day has the same night already
 */
export const takeHealthSleep = (
    stored: { healthSleep?: unknown } | undefined, night: SleepNight,
): { healthSleep: SleepNight } | null => {
    const next = readNight(night);
    const known = readNight(stored?.healthSleep);
    if (!next) return null;
    const isSame = known?.asleep === next.asleep && known.awake === next.awake && known.minutes === next.minutes;
    return isSame ? null : { healthSleep: next };
};

/**
 * How long a night was.
 * @param night - The night
 * @returns The minutes asleep where they are known, otherwise those from falling asleep to waking up
 */
export const sleepMinutes = (night: SleepNight): number => night.minutes ?? minutesBetween(night.asleep, night.awake);

/**
 * Splits minutes into hours and minutes, to be said as "7 h 20 min".
 * @param minutes - Whole minutes
 * @returns The full hours and the minutes left
 */
export const hoursAndMinutes = (minutes: number): { hours: number; minutes: number } =>
    ({ hours: Math.floor(minutes / MINUTES_PER_HOUR), minutes: minutes % MINUTES_PER_HOUR });

/**
 * Reads a typed clock time.
 * @param text - The time as typed, with or without a colon
 * @returns The time as 'HH:MM', or null when it is none
 */
export const parseSleepTime = (text: string): string | null => {
    const match = TYPED_TIME_PATTERN.exec(text.trim());
    const time = match ? `${(match[1] ?? '').padStart(2, '0')}:${match[2]}` : '';
    return CLOCK_TIME_PATTERN.test(time) ? time : null;
};

// How far clock times lie from their own average, on average. The average is taken on the circle of
// the day: the one of 23:30 and 00:30 is midnight, not noon.
const averageDeviation = (times: readonly string[]): number => {
    const angles = times.map(time => (clockMinutes(time) / MINUTES_PER_DAY) * 2 * Math.PI);
    const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0);
    const averageAngle = Math.atan2(sum(angles.map(Math.sin)), sum(angles.map(Math.cos)));
    const deviations = angles.map(angle => {
        const apart = angle - averageAngle;
        return Math.abs(Math.atan2(Math.sin(apart), Math.cos(apart)));
    });
    return (sum(deviations) / times.length / (2 * Math.PI)) * MINUTES_PER_DAY;
};

/**
 * How regular some nights were: how far falling asleep and waking up lie from their own average times.
 * @param nights - The nights
 * @returns The average deviation in minutes, or null with too few nights to say
 */
export const sleepDeviation = (nights: readonly SleepNight[]): number | null => {
    if (nights.length < MIN_NIGHTS_FOR_REGULARITY) return null;
    const asleep = averageDeviation(nights.map(night => night.asleep));
    const awake = averageDeviation(nights.map(night => night.awake));
    return Math.round((asleep + awake) / 2);
};
