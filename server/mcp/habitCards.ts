/**
 * What the cards on contacts, sunscreen, smoking, alcohol and the heart say about a day, for Claude (#560).
 */
import type { DailyData } from '@core/storage/types';
import { ALCOHOL_GRAMS, alcoholGrams, readAlcoholDay } from '@core/utils/alcohol';
import { readHeartDay } from '@core/utils/heart';
import type { HomeCardKey } from '@core/utils/homeCards';
import { readTick, tickState } from '@core/utils/tickCards';
import type { TickCardKey } from '@core/utils/tickCards';

/** The cards of habits and the heart, in the order the answers name them. */
export const HABIT_CARDS = ['contacts', 'sunscreen', 'alcohol', 'smoking', 'heart'] as const satisfies readonly HomeCardKey[];

/** One of {@link HABIT_CARDS}. */
export type HabitCard = typeof HABIT_CARDS[number];

/**
 * What the cards of habits and the heart say about a day.
 * @param day - The day's tracking data
 * @param passive - The cards that count as done until the user says otherwise
 * @returns The cards for Claude, null where nothing is known
 */
export const habitsForClaude = (day: DailyData, passive: ReadonlySet<HomeCardKey>): Record<HabitCard, unknown> => {
    // true, false, or nothing known; a passive card assumes the good answer and says so.
    const tickOf = (card: TickCardKey, name: string): Record<string, unknown> | null => {
        const state = tickState(readTick(day, card), passive.has(card));
        return state === 'open' ? null : { [name]: state !== 'missed', ...(state === 'assumed' ? { assumed: true } : {}) };
    };
    const alcohol = readAlcoholDay(day);
    const alcoholForClaude = (): Record<string, unknown> | null => {
        if (alcohol.drinks.length > 0) {
            return { grams: alcoholGrams([alcohol]), drinks: alcohol.drinks.map(({ id, drink }) => ({ id, drink, grams: ALCOHOL_GRAMS[drink] })) };
        }
        if (alcohol.isNoneNoted) return { grams: 0, drinks: [] };
        return passive.has('alcohol') ? { grams: 0, drinks: [], assumed: true } : null;
    };
    const { sleepPulse, restingPulse, cardio } = readHeartDay(day);
    const heart = {
        ...(sleepPulse === null ? {} : { pulseAsleep: sleepPulse }), ...(restingPulse === null ? {} : { pulseAtRest: restingPulse }), ...(cardio === null ? {} : { vo2max: cardio }),
    };
    return {
        contacts: tickOf('contacts', 'done'),
        sunscreen: tickOf('sunscreen', 'done'),
        alcohol: alcoholForClaude(),
        smoking: tickOf('smoking', 'smokeFree'),
        heart: Object.keys(heart).length > 0 ? heart : null,
    };
};

/**
 * Whether something was noted or measured on each of these cards.
 * @param day - The day's tracking data
 * @returns The cards with an entry
 */
export const loggedHabits = (day: DailyData): Record<HabitCard, boolean> => {
    const alcohol = readAlcoholDay(day);
    return {
        contacts: readTick(day, 'contacts') !== null,
        sunscreen: readTick(day, 'sunscreen') !== null,
        alcohol: alcohol.drinks.length > 0 || alcohol.isNoneNoted,
        smoking: readTick(day, 'smoking') !== null,
        heart: Object.values(readHeartDay(day)).some(value => value !== null),
    };
};
