import { BODY_PARTS, MUSCLES_OF_PART } from './muscleGroups';
import type { BodyPart, MuscleGroup } from './muscleGroups';
import type { Muscle, MuscleShares, PlannedExercise, TrainingSplit } from './types';

/** Sets, and drop sets apart from them; each drop set counts as a whole set of its own. */
export interface SetCount {
    sets: number;
    drops: number;
}

/** The weekly sets of one body part, and of each of its muscles that gets any. */
export interface PartSets extends SetCount {
    part: BodyPart;
    muscles: (SetCount & { muscle: Muscle })[];
}

/**
 * The sets planned in some exercises, as entered, whatever they train.
 * @param exercises - The planned exercises of a day or a whole split
 * @returns Their sets and drop sets
 */
export const countSets = (exercises: readonly PlannedExercise[]): SetCount => {
    const count: SetCount = { sets: 0, drops: 0 };
    for (const exercise of exercises) {
        count.sets += exercise.sets;
        count.drops += exercise.drops;
    }
    return count;
};

// The sets of some exercises, each weighted by the share something gets of it.
const weightedSets = (
    exercises: readonly PlannedExercise[],
    musclesOf: (exerciseId: string) => MuscleShares,
    shareOf: (muscles: MuscleShares) => number,
): SetCount => {
    const count: SetCount = { sets: 0, drops: 0 };
    for (const exercise of exercises) {
        const share = shareOf(musclesOf(exercise.exerciseId));
        count.sets += exercise.sets * share;
        count.drops += exercise.drops * share;
    }
    return count;
};

/**
 * The sets each body part gets in a week of a split, every day trained once. A part gets as much of a
 * set as its most trained muscle, as in `groupShare`.
 * @param split - The split
 * @param musclesOf - The muscle shares of an exercise, by its id
 * @returns Every body part in its usual order, also those without sets
 */
export const weeklySets = (split: Pick<TrainingSplit, 'days'>, musclesOf: (exerciseId: string) => MuscleShares): PartSets[] => {
    const exercises = split.days.flatMap(day => day.exercises);
    return BODY_PARTS.map(part => ({
        part,
        ...weightedSets(exercises, musclesOf, muscles => Math.max(...MUSCLES_OF_PART[part].map(muscle => muscles[muscle] ?? 0))),
        muscles: MUSCLES_OF_PART[part]
            .map(muscle => ({ muscle, ...weightedSets(exercises, musclesOf, muscles => muscles[muscle] ?? 0) }))
            .filter(count => count.sets + count.drops > 0),
    }));
};

/**
 * The muscle groups a day trains, the most trained first.
 * @param exercises - The day's exercises
 * @param mainGroup - The group an exercise is filed under, by its id
 * @returns The groups, each once
 */
export const groupsOfDay = (exercises: readonly PlannedExercise[], mainGroup: (exerciseId: string) => MuscleGroup | 'other'): MuscleGroup[] => {
    const sets = new Map<MuscleGroup, number>();
    for (const exercise of exercises) {
        const group = mainGroup(exercise.exerciseId);
        if (group !== 'other') sets.set(group, (sets.get(group) ?? 0) + exercise.sets + exercise.drops);
    }
    return [...sets.entries()].sort((a, b) => b[1] - a[1]).map(([group]) => group);
};
