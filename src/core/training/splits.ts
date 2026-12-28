import type { Exercise } from './exerciseCatalogue';
import { suggestedRestOf } from './rest';
import { HOLD_REST_SECONDS, asMeasured } from './sports';
import type { SplitTemplate, TemplateDayName } from './splitTemplates';
import type { PlannedExercise, TrainingDay, TrainingSplit } from './types';

// What a newly added exercise starts with.
const NEW_SETS = 3;
/** The reps of an exercise that was just added. */
export const PLANNED_REPS = 8;

/**
 * An id for a new split, day, exercise or entry; made on the device, so it is random enough for two
 * devices never to make the same one.
 * @returns The id
 */
export const createTrainingId = (): string => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/**
 * An exercise planned with the usual sets and reps, or the usual time. One of strength training that trains no
 * muscle is a warm-up, without sets.
 * @param exercise - The exercise
 * @returns The new entry
 */
export const planExercise = ({ id, group, sport, measure }: Pick<Exercise, 'id' | 'group' | 'sport' | 'measure'>): PlannedExercise => {
    const hasSets = measure === 'sets' && (group !== 'other' || sport !== 'strength');
    const planned = asMeasured({ id: createTrainingId(), exerciseId: id, sets: hasSets ? NEW_SETS : 0, reps: hasSets ? PLANNED_REPS : 0, drops: 0 }, measure);
    // One of the user's own is not known as a stretch by its id, so its short rest is stored with it.
    const isStretchByReps = sport === 'stretching' && suggestedRestOf(planned, {}) > HOLD_REST_SECONDS;
    return isStretchByReps ? { ...planned, restSeconds: HOLD_REST_SECONDS } : planned;
};

/**
 * Takes an exercise out of a day once: the entry added last, so one set up earlier stays.
 * @param planned - The day's exercises
 * @param exerciseId - The exercise
 * @returns The exercises without that entry; the same ones when the exercise is not among them
 */
export const withoutLastOf = (planned: readonly PlannedExercise[], exerciseId: string): PlannedExercise[] => {
    const last = planned.map(entry => entry.exerciseId).lastIndexOf(exerciseId);
    return planned.filter((_, index) => index !== last);
};

/**
 * A new split, empty or copied from a template of the example plans.
 * @param name - Its name
 * @param template - The template, or null for one without days
 * @param dayName - The translated name of a template's day
 * @returns The split, ready to store
 */
export const createSplit = (name: string, template: SplitTemplate | null, dayName: (day: TemplateDayName) => string): TrainingSplit => ({
    id: createTrainingId(),
    name,
    createdAt: new Date().toISOString(),
    days: (template?.days ?? []).map(day => ({
        id: createTrainingId(),
        name: dayName(day.name),
        exercises: day.exercises.map(([exerciseId, sets, reps, drops = 0]) => ({ id: createTrainingId(), exerciseId, sets, reps, drops })),
    })),
});

/**
 * A list with one item moved up or down; at an end it stays where it is.
 * @param items - The list
 * @param index - The item's place
 * @param by - How many places to move it, negative for up
 * @returns A new list
 */
export const moveItem = <Item>(items: readonly Item[], index: number, by: number): Item[] => {
    const moved = [...items];
    const target = index + by;
    if (target < 0 || target >= items.length) return moved;
    moved.splice(target, 0, ...moved.splice(index, 1));
    return moved;
};

/**
 * The split with a day saved: in its place, or at the end when it is new. Which trainings share a weekday
 * is `withUnitsOn`'s business (`dayPlan.ts`).
 * @param split - The split
 * @param day - The day
 * @returns A new split
 */
export const withDay = (split: TrainingSplit, day: TrainingDay): TrainingSplit => {
    const isKnown = split.days.some(existing => existing.id === day.id);
    const days = split.days.map(existing => (existing.id === day.id ? day : existing));
    return { ...split, days: isKnown ? days : [...days, day] };
};

/**
 * The split without one exercise, for when that exercise is deleted.
 * @param split - The split
 * @param exerciseId - The deleted exercise
 * @returns A new split, or the same one when it never held the exercise
 */
export const withoutExercise = (split: TrainingSplit, exerciseId: string): TrainingSplit => {
    if (!split.days.some(day => day.exercises.some(entry => entry.exerciseId === exerciseId))) return split;
    return { ...split, days: split.days.map(day => ({ ...day, exercises: day.exercises.filter(entry => entry.exerciseId !== exerciseId) })) };
};

/**
 * The split with a change made to each of its planned exercises.
 * @param split - The split
 * @param change - Gives the changed exercise, or the same one
 * @param exceptDay - The id of a day to leave as it is
 * @returns A new split
 */
export const withEachExercise = (split: TrainingSplit, change: (entry: PlannedExercise) => PlannedExercise, exceptDay?: string): TrainingSplit =>
    ({ ...split, days: split.days.map(day => (day.id === exceptDay ? day : { ...day, exercises: day.exercises.map(change) })) });
