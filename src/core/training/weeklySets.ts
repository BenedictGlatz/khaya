import { timesPerWeek } from './schedule';
import { BODY_PARTS, MUSCLES_OF_PART } from './muscleGroups';
import type { BodyPart, MuscleGroup } from './muscleGroups';
import { isHold, isTimed } from './sports';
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
 * The sets planned in some exercises, as entered, whatever they train; without sessions and rounds.
 * @param exercises - The planned exercises of a day or a whole split
 * @returns Their sets and drop sets
 */
export const countSets = (exercises: readonly PlannedExercise[]): SetCount => {
    const count: SetCount = { sets: 0, drops: 0 };
    for (const exercise of exercises) {
        if (isTimed(exercise) && !isHold(exercise)) continue;
        count.sets += exercise.sets;
        count.drops += exercise.drops;
    }
    return count;
};

// The week's sets, each weighted by the share something gets of it.
const weightedSets = (
    days: readonly { exercises: readonly PlannedExercise[]; times: number }[],
    musclesOf: (exerciseId: string) => MuscleShares,
    shareOf: (muscles: MuscleShares) => number,
): SetCount => {
    const count: SetCount = { sets: 0, drops: 0 };
    for (const { exercises, times } of days) {
        for (const exercise of exercises) {
            if (isTimed(exercise) && !isHold(exercise)) continue;
            const share = shareOf(musclesOf(exercise.exerciseId)) * times;
            count.sets += exercise.sets * share;
            count.drops += exercise.drops * share;
        }
    }
    return count;
};

/**
 * The sets each body part gets in a week of a split, each day as often as its weekdays or the rhythm say. A part gets as much of a
 * set as its most trained muscle, as in `groupShare`.
 * @param split - The split
 * @param musclesOf - The muscle shares of an exercise, by its id
 * @returns Every body part in its usual order, also those without sets
 */
export const weeklySets = (split: Pick<TrainingSplit, 'days' | 'rhythm'>, musclesOf: (exerciseId: string) => MuscleShares): PartSets[] => {
    const days = split.days.map(day => ({ exercises: day.exercises, times: timesPerWeek(split, day) }));
    return BODY_PARTS.map(part => ({
        part,
        ...weightedSets(days, musclesOf, muscles => Math.max(...MUSCLES_OF_PART[part].map(muscle => muscles[muscle] ?? 0))),
        muscles: MUSCLES_OF_PART[part]
            .map(muscle => ({ muscle, ...weightedSets(days, musclesOf, muscles => muscles[muscle] ?? 0) }))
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
        if (group !== 'other' && (!isTimed(exercise) || isHold(exercise))) sets.set(group, (sets.get(group) ?? 0) + exercise.sets + exercise.drops);
    }
    return [...sets.entries()].sort((a, b) => b[1] - a[1]).map(([group]) => group);
};
