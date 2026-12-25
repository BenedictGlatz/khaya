// Sports beside strength training, and exercises done by time instead of reps (#501, ADR 0063).
import type { Exercise } from './exerciseCatalogue';
import type { Measure, PlannedExercise, TrainingSplit } from './types';

/** The sports the app brings along; any other is one the user named. */
export const SPORTS = ['strength', 'cardio', 'boxing'] as const;

/** A sport the app brings along. */
export type LibrarySport = typeof SPORTS[number];

/** The sport of an exercise that names none. */
export const DEFAULT_SPORT: LibrarySport = 'strength';

/** What a session or a round, its distance and its heart rate can be; lengths in seconds, `step` for a round's − and +. */
export const TIME_LIMITS = { minSeconds: 30, maxSeconds: 36000, step: 30, km: 999, bpm: 250 } as const;

const SECONDS_PER_MINUTE = 60;
const NEW_SESSION_SECONDS = 20 * SECONDS_PER_MINUTE;
const NEW_ROUNDS = 3;
const NEW_ROUND_SECONDS = 3 * SECONDS_PER_MINUTE;
/** The rest between two rounds unless another is set: a minute, as in a boxing match. */
export const ROUND_REST_SECONDS = 60;

/**
 * Whether the app brings a sport along, and so has a translated name for it.
 * @param sport - The sport
 * @returns False for one the user named
 */
export const isLibrarySport = (sport: string): sport is LibrarySport => (SPORTS as readonly string[]).includes(sport);

/**
 * Every sport there is an exercise for.
 * @param catalogue - All exercises
 * @param language - The language to sort the user's own sports in
 * @returns The app's sports first, then the user's own by name
 */
export const sportsOf = (catalogue: readonly Pick<Exercise, 'sport'>[], language: string): string[] => {
    const own = new Set(catalogue.map(exercise => exercise.sport).filter(sport => !isLibrarySport(sport)));
    return [...SPORTS, ...[...own].sort((one, other) => one.localeCompare(other, language))];
};

/**
 * How the exercises of a sport are usually measured, for a new one.
 * @param sport - The sport
 * @returns The measure
 */
export const usualMeasure = (sport: string): Measure => {
    if (sport === 'strength') return 'sets';
    return sport === 'boxing' ? 'rounds' : 'minutes';
};

/**
 * Whether a planned or logged entry goes by time.
 * @param entry - The planned exercise or the logged set
 * @param entry.seconds - How long it takes, if it is given
 * @returns True for minutes and rounds
 */
export const isTimed = (entry: { seconds?: number }): boolean => entry.seconds !== undefined;

/**
 * A planned exercise in the measure of its exercise, which may have been changed since it was planned.
 * @param entry - The planned exercise
 * @param measure - The exercise's measure
 * @returns The same entry when it fits, else one with usual values for what is missing
 */
export const asMeasured = (entry: PlannedExercise, measure: Measure): PlannedExercise => {
    if (measure === 'sets') {
        if (!isTimed(entry)) return entry;
        const { seconds: _seconds, ...others } = entry;
        return others;
    }
    const isRounds = measure === 'rounds';
    const sets = isRounds ? entry.sets || NEW_ROUNDS : 1;
    if (isTimed(entry) && entry.sets === sets) return entry;
    return { ...entry, sets, reps: 0, drops: 0, seconds: entry.seconds ?? (isRounds ? NEW_ROUND_SECONDS : NEW_SESSION_SECONDS) };
};

/**
 * A plan with every exercise in its measure, see {@link asMeasured}.
 * @param split - The plan
 * @param measureOf - The measure of an exercise by its id
 * @returns The plan
 */
export const measuredSplit = (split: TrainingSplit, measureOf: (exerciseId: string) => Measure): TrainingSplit => ({
    ...split,
    days: split.days.map(day => ({ ...day, exercises: day.exercises.map(entry => asMeasured(entry, measureOf(entry.exerciseId))) })),
});

/**
 * How long the exercises by time take, without the rests.
 * @param exercises - The planned exercises
 * @returns Minutes, 0 without any
 */
export const plannedMinutes = (exercises: readonly PlannedExercise[]): number =>
    toMinutes(exercises.reduce((sum, entry) => sum + entry.sets * (entry.seconds ?? 0), 0));

/**
 * Seconds as minutes.
 * @param seconds - The seconds
 * @returns Minutes, to a hundredth
 */
export function toMinutes(seconds: number): number {
    return Math.round((seconds / SECONDS_PER_MINUTE) * 100) / 100;
}

/**
 * Minutes as seconds, within the limits.
 * @param minutes - The minutes
 * @returns Whole seconds
 */
export const toSeconds = (minutes: number): number => Math.min(TIME_LIMITS.maxSeconds, Math.max(0, Math.round(minutes * SECONDS_PER_MINUTE)));
