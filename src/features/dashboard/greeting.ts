/**
 * The dashboard's greeting for the time of day.
 */

// Hours of the day at which the greeting changes.
const AFTERNOON_STARTS_AT_HOUR = 12;
const EVENING_STARTS_AT_HOUR = 18;

/** Translation key of each greeting. */
export type GreetingKey = 'goodMorning' | 'goodAfternoon' | 'goodEvening';

/**
 * The greeting for an hour of the day.
 * @param hour - 0 to 23
 * @returns Morning before noon, afternoon until six, evening after
 */
export const greetingKey = (hour: number): GreetingKey => {
    if (hour < AFTERNOON_STARTS_AT_HOUR) return 'goodMorning';
    if (hour < EVENING_STARTS_AT_HOUR) return 'goodAfternoon';
    return 'goodEvening';
};
