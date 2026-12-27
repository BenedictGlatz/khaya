// Where the weekly sets of one muscle come from, and changing them right there (#513).
import { setsBeyond } from './bestSets';
import type { SetAims } from './bestSets';
import type { Exercise } from './exerciseCatalogue';
import { timesPerWeek } from './schedule';
import { isHold, isTimed } from './sports';
import type { Muscle, MuscleShares, PlannedExercise, TrainingSplit } from './types';

/** One planned exercise that trains a muscle. */
export interface MuscleSource {
    dayId: string;
    dayName: string;
    entry: PlannedExercise;
    /** How much of each set the muscle gets, above 0 and up to 1. */
    share: number;
    /** How often its training comes in a week, in a rhythm the average. */
    times: number;
    /** What the muscle gets of it in a week, drop sets included. */
    total: number;
}

/**
 * The planned exercises the weekly sets of a muscle come from.
 * @param split - The plan
 * @param muscle - The muscle
 * @param musclesOf - The muscle shares of an exercise, by its id
 * @returns The exercises, those that hit it most first; together they make its count in `weeklySets`
 */
export const muscleSources = (split: Pick<TrainingSplit, 'days' | 'rhythm'>, muscle: Muscle, musclesOf: (exerciseId: string) => MuscleShares): MuscleSource[] =>
    split.days.flatMap(day => {
        const times = timesPerWeek(split, day);
        return day.exercises.flatMap((entry): MuscleSource[] => {
            const share = musclesOf(entry.exerciseId)[muscle] ?? 0;
            // Sessions and rounds have no sets to count.
            if (share <= 0 || (isTimed(entry) && !isHold(entry))) return [];
            return [{ dayId: day.id, dayName: day.name, entry, share, times, total: (entry.sets + entry.drops) * share * times }];
        });
    }).sort((a, b) => b.share - a.share);

/**
 * The exercises that hit a muscle fully and are not in the plan yet.
 * @param split - The plan
 * @param muscle - The muscle
 * @param catalogue - All exercises
 * @returns Them, in the order of the catalogue
 */
export const fullExercisesFor = (split: Pick<TrainingSplit, 'days'>, muscle: Muscle, catalogue: readonly Exercise[]): Exercise[] => {
    const planned = new Set(split.days.flatMap(day => day.exercises.map(entry => entry.exerciseId)));
    return catalogue.filter(({ id, muscles, measure }) => muscles[muscle] === 1 && (measure === 'sets' || measure === 'holds') && !planned.has(id));
};

/**
 * The plan with more or fewer sets of one planned exercise.
 * @param split - The plan
 * @param entryId - The planned exercise's own id
 * @param by - How many more, negative for fewer
 * @param max - The most sets an exercise can have
 * @returns A new plan, with at least one set
 */
export const withSetsBy = (split: TrainingSplit, entryId: string, by: number, max: number): TrainingSplit => ({
    ...split,
    days: split.days.map(day => ({
        ...day,
        exercises: day.exercises.map(entry => (entry.id === entryId ? { ...entry, sets: Math.min(max, Math.max(1, entry.sets + by)) } : entry)),
    })),
});

/**
 * The plan with an exercise added at the end of a training.
 * @param split - The plan
 * @param dayId - The training
 * @param entry - The planned exercise
 * @returns A new plan
 */
export const withExerciseAdded = (split: TrainingSplit, dayId: string, entry: PlannedExercise): TrainingSplit =>
    ({ ...split, days: split.days.map(day => (day.id === dayId ? { ...day, exercises: [...day.exercises, entry] } : day)) });

/** One of the pieces of a bar: how many sets it stands for, and how much of it is filled, 0 to 1. */
export interface BarPiece {
    sets: number;
    filled: number;
}

/**
 * The bar of a body part in up to three pieces: to the minimum, on to the start of the best range, and that range.
 * @param sets - Its weekly sets, drop sets included
 * @param aims - Its minimum and best range
 * @returns The pieces, without empty ones, and the sets beyond the range
 */
export const setsBar = (sets: number, { minimum, best }: SetAims): { pieces: BarPiece[]; beyond: number } => {
    const limits = [0, minimum, best.min, best.max];
    const pieces = limits.slice(1).map((end, index): BarPiece => {
        const start = limits[index] ?? 0;
        const size = end - start;
        return { sets: size, filled: size > 0 ? Math.min(1, Math.max(0, (sets - start) / size)) : 0 };
    });
    return { pieces: pieces.filter(piece => piece.sets > 0), beyond: setsBeyond({ sets, drops: 0 }, best) };
};
