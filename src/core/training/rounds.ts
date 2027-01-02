// Rounds with their breaks (ADR 0090): the heart does not come to rest in them, so they are part of the endurance, and somebody who
// trains in a pair holds the bag meanwhile.
import { ROUND_REST_SECONDS, isHold, isTimed, toMinutes } from './sports';
import type { LoggedExercise, LoggedSet, PlannedExercise } from './types';

/** The time of some rounds, in seconds. */
export interface RoundTimes {
    work: number;
    /** Between the rounds and, in a pair, the partner's rounds with the changes before and after them. */
    breaks: number;
}

const sum = (values: readonly number[]): number => values.reduce((total, value) => total + value, 0);

/**
 * How long some rounds take with their breaks.
 * @param rounds - The length of each round in seconds
 * @param rest - The rest between two rounds, or the change between two partners, in seconds
 * @param withPartner - Whether a partner does a round as long after each
 * @returns The times
 */
export const roundTimes = (rounds: readonly number[], rest: number, withPartner = false): RoundTimes => {
    const work = sum(rounds);
    const between = Math.max(0, rounds.length - 1) * rest;
    return { work, breaks: between + (withPartner ? work + rounds.length * rest : 0) };
};

/**
 * How long a planned session or its rounds take.
 * @param entry - The planned exercise, one by minutes or rounds
 * @returns The times; a session in one go has no breaks
 */
export const plannedTimes = (entry: PlannedExercise): RoundTimes =>
    roundTimes(Array.from({ length: entry.sets }, () => entry.seconds ?? 0), entry.restSeconds ?? ROUND_REST_SECONDS, entry.withPartner);

/**
 * How long the sessions and rounds take with their breaks. Holds count as sets instead.
 * @param exercises - The planned exercises
 * @returns Minutes, 0 without any
 */
export const plannedMinutes = (exercises: readonly PlannedExercise[]): number =>
    toMinutes(sum(exercises.filter(entry => isTimed(entry) && !isHold(entry)).map(entry => {
        const { work, breaks } = plannedTimes(entry);
        return work + breaks;
    })));

/**
 * How long the done sessions or rounds of an exercise took with their breaks, as planned: nobody notes when a break ended.
 * @param exercise - The exercise in the workout
 * @returns Seconds
 */
export const doneSeconds = ({ measure, rest, withPartner, sets }: Pick<LoggedExercise, 'measure' | 'rest' | 'withPartner'> & { sets: readonly LoggedSet[] }): number => {
    const lengths = sets.filter(({ at }) => at !== null).map(({ seconds }) => seconds ?? 0);
    if (measure !== 'rounds') return sum(lengths);
    const { work, breaks } = roundTimes(lengths, rest, withPartner);
    return work + breaks;
};
