// The pulse and the cardio fitness of the heart card (#556, ADR 0084). Pure, so Start, the server and the score read them alike.
import { DAYS_PER_WEEK } from '@core/constants';
import type { ISODate } from '@core/storage/types';
import { addDays, fromLocalISODate, toLocalISODate } from './dates';

/** A day from Apple Health: the pulse of the night the user woke up from that day, and the watch's estimate of the fitness. */
export interface HealthHeartDay {
    date: ISODate;
    /** Beats per minute while asleep. */
    pulse?: number;
    /** VO2max in ml/kg/min. */
    cardio?: number;
}

/** What is known of the heart on a day. */
export interface HeartDay {
    /** Asleep, from Apple Health. */
    sleepPulse: number | null;
    /** At rest, counted and typed in by the user. */
    restingPulse: number | null;
    cardio: number | null;
}

/** Which pulse the card goes by. The one asleep lies lower, so each has a range of its own. */
export type PulseKind = 'asleep' | 'resting';

/**
 * The highest average that is still in the good range. At rest: below 70, the group with the lowest risk in Nauman 2011
 * (https://doi.org/10.1001/jama.2011.1732). Asleep the pulse is 20 to 30 % lower; 60 is the upper end of what is usual.
 */
export const GOOD_PULSE_MAX: Readonly<Record<PulseKind, number>> = { asleep: 60, resting: 69 };

/** What can be a pulse at rest, and a VO2max. */
export const PULSE_LIMITS = { min: 25, max: 200 } as const;
/** What can be a VO2max. */
export const CARDIO_LIMITS = { min: 10, max: 100 } as const;

/** Over how many weeks the level is the average. */
export const PULSE_LEVEL_WEEKS = 4;
/** How many weeks the card's line shows. */
export const PULSE_CHART_WEEKS = 8;
/** How far back an earlier estimate of the fitness is looked for. */
export const HEART_DAYS = 12 * DAYS_PER_WEEK;

const within = (value: unknown, { min, max }: { min: number; max: number }): number | null =>
    (typeof value === 'number' && value >= min && value <= max ? value : null);

/**
 * Reads what a day's tracking data holds about the heart.
 * @param stored - The day's tracking data, possibly nothing
 * @returns The values, null for whatever is missing or nonsense
 */
export const readHeartDay = (stored: { healthPulse?: unknown; restingPulse?: unknown; healthCardio?: unknown } | undefined): HeartDay => ({
    sleepPulse: within(stored?.healthPulse, PULSE_LIMITS),
    restingPulse: within(stored?.restingPulse, PULSE_LIMITS),
    cardio: within(stored?.healthCardio, CARDIO_LIMITS),
});

/**
 * What a day from Apple Health changes about the stored one.
 * @param stored - The day's tracking data, possibly nothing
 * @param day - The day as the server gives it
 * @returns The fields to change, or null when it says nothing new
 */
export const takeHealthHeart = (
    stored: { healthPulse?: unknown; healthCardio?: unknown } | undefined, day: HealthHeartDay,
): { healthPulse?: number; healthCardio?: number } | null => {
    const pulse = within(day.pulse, PULSE_LIMITS);
    const cardio = within(day.cardio, CARDIO_LIMITS);
    const changes = {
        ...(pulse !== null && pulse !== stored?.healthPulse ? { healthPulse: pulse } : {}),
        ...(cardio !== null && cardio !== stored?.healthCardio ? { healthCardio: cardio } : {}),
    };
    return Object.keys(changes).length > 0 ? changes : null;
};

/**
 * Reads a pulse the user typed.
 * @param text - The field's text
 * @returns The pulse, or null when it cannot be one
 */
export const parsePulse = (text: string): number | null => (/^\s*\d{2,3}\s*$/.test(text) ? within(Number(text), PULSE_LIMITS) : null);

/** `none`: nothing measured lately. `measuring`: not yet four weeks. Else whether the average lies in the good range. */
export type PulseLevel = 'none' | 'measuring' | 'good' | 'high';

/** What the heart card shows. */
export interface HeartSummary {
    level: PulseLevel;
    kind: PulseKind;
    /** The average of the last four weeks, whole; null without one. */
    pulse: number | null;
    /** In which of the first four weeks the user is while measuring, from 1. */
    week: number;
    /** The averages of the last eight weeks, the latest last; null for a week without a value. */
    weeks: (number | null)[];
    /** The latest estimate of the fitness, and how much it changed since the oldest one known, and since how many weeks; null without one. */
    cardio: { value: number; change: number; weeks: number } | null;
}

const average = (values: readonly number[]): number | null =>
    (values.length > 0 ? values.reduce((sum, value) => sum + value, 0) / values.length : null);

/**
 * Sums the heart up over the last weeks. A pulse from the nights goes before one counted by hand, and the two are never mixed.
 * @param days - What is known, by day
 * @param today - Today
 * @returns The level, the line and the fitness
 */
export const heartSummary = (days: Readonly<Partial<Record<ISODate, HeartDay>>>, today: ISODate): HeartSummary => {
    const dayBefore = (back: number): HeartDay | undefined => days[toLocalISODate(addDays(fromLocalISODate(today), -back))];
    const levelDays = PULSE_LEVEL_WEEKS * DAYS_PER_WEEK;
    const ages = Array.from({ length: HEART_DAYS }, (_unused, back) => back);
    const hasNights = ages.some(back => back < levelDays && typeof dayBefore(back)?.sleepPulse === 'number');
    const pulseOf = (back: number): number | null => (hasNights ? dayBefore(back)?.sleepPulse : dayBefore(back)?.restingPulse) ?? null;
    const averageOf = (from: number, until: number): number | null =>
        average(ages.slice(from, until).map(pulseOf).filter(pulse => pulse !== null));

    const kind: PulseKind = hasNights ? 'asleep' : 'resting';
    const measured = ages.filter(back => pulseOf(back) !== null);
    const oldest = measured.at(-1) ?? 0;
    const levelAverage = averageOf(0, levelDays);
    const pulse = levelAverage === null ? null : Math.round(levelAverage);
    const levelOf = (): PulseLevel => {
        if (pulse === null) return 'none';
        // The last day of the fourth week is the 28th one.
        if (oldest < levelDays - 1) return 'measuring';
        return pulse <= GOOD_PULSE_MAX[kind] ? 'good' : 'high';
    };

    const withCardio = ages.filter(back => typeof dayBefore(back)?.cardio === 'number');
    const cardioOf = (back: number | undefined): number => Math.round(back === undefined ? 0 : dayBefore(back)?.cardio ?? 0);
    const [newest, first] = [withCardio[0], withCardio.at(-1)];
    return {
        level: levelOf(),
        kind,
        pulse,
        week: Math.min(PULSE_LEVEL_WEEKS, Math.floor(oldest / DAYS_PER_WEEK) + 1),
        weeks: Array.from({ length: PULSE_CHART_WEEKS }, (_unused, index) => {
            const back = PULSE_CHART_WEEKS - 1 - index;
            return averageOf(back * DAYS_PER_WEEK, (back + 1) * DAYS_PER_WEEK);
        }),
        cardio: newest === undefined || first === undefined ? null : {
            value: cardioOf(newest), change: cardioOf(newest) - cardioOf(first), weeks: Math.round((first - newest) / DAYS_PER_WEEK),
        },
    };
};

/**
 * What the heart gives of its points (#556): everything in the good range, while it is still being measured, and above the
 * range for somebody who trains regularly, as the pulse takes weeks to months to follow.
 * @param level - How the pulse stands
 * @param isTrainingRegular - Whether the planned trainings of the last four weeks were done
 * @returns 1 or 0; null without a measurement, which takes the heart out of the score
 */
export const heartShare = (level: PulseLevel, isTrainingRegular: boolean): number | null => {
    if (level === 'none') return null;
    return level === 'high' && !isTrainingRegular ? 0 : 1;
};
