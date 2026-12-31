// The points for sleep (#564), out of the nights the sleep card knows (ADR 0075).
import {
    IRREGULAR_SLEEP_DEVIATION, RECOMMENDED_SLEEP_HOURS, REGULAR_SLEEP_DEVIATION, SLEEP_SCORE_DAYS, SLEEP_ZERO_HOURS,
} from '@core/constants/dayScore';
import { ADULT_AGE } from '@core/constants/micronutrients';
import type { ISODate } from '@core/storage/types';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { sleepDeviation, sleepMinutes } from '@core/utils/sleep';
import type { SleepNight } from '@core/utils/sleep';
import { shareBetween } from './scoreParts';
import type { PartResult } from './scoreParts';

const MINUTES_PER_HOUR = 60;

/** The nights by the day of waking up; a day without one is missing or null. */
export type Nights = Readonly<Partial<Record<ISODate, SleepNight | null>>>;

/**
 * How near a night's length came to the recommended one.
 * @param minutes - The minutes slept
 * @param age - The person's age, or null when it is unknown; they then count as an adult
 * @returns 0 to 1; far too long gives as little as far too short
 */
export const durationShare = (minutes: number, age: number | null): number => {
    const { min, max } = RECOMMENDED_SLEEP_HOURS[age !== null && age < ADULT_AGE ? 'minor' : 'adult'];
    const hours = minutes / MINUTES_PER_HOUR;
    return hours < min ? shareBetween(hours, min, min - SLEEP_ZERO_HOURS) : shareBetween(hours, max, max + SLEEP_ZERO_HOURS);
};

/**
 * What is known about the sleep. A night that is missing is stood in for by the average of the week's others. With too
 * few nights to say how regular they are, the duration has all the points; without any night in a week, sleep is not counted.
 * @param date - The day, whose night is the one woken up from
 * @param nights - The nights, or null when the sleep card is switched off
 * @param age - The person's age, or null when it is unknown
 * @returns The part and what it consists of
 */
export const sleepResult = (date: ISODate, nights: Nights | null, age: number | null): PartResult => {
    const week = Array.from({ length: SLEEP_SCORE_DAYS }, (_, daysAgo) => nights?.[toLocalISODate(addDays(fromLocalISODate(date), -daysAgo))])
        .filter((night): night is SleepNight => Boolean(night));
    const lastNight = nights?.[date];
    const counted = lastNight ? [lastNight] : week;
    const minutes = counted.reduce((sum, night) => sum + sleepMinutes(night), 0) / counted.length;
    const deviation = sleepDeviation(week);
    return {
        key: 'sleep',
        parts: [
            { key: 'regularity', share: deviation === null ? null : shareBetween(deviation, REGULAR_SLEEP_DEVIATION, IRREGULAR_SLEEP_DEVIATION) },
            { key: 'duration', share: counted.length > 0 ? durationShare(minutes, age) : null },
        ],
    };
};
