import type { Muscle, MuscleShares } from './types';

/** The groups the muscles are shown in, in the order they are listed. */
export const MUSCLE_GROUPS = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'forearms', 'abs', 'legs'] as const;

/** One group of muscles. */
export type MuscleGroup = typeof MUSCLE_GROUPS[number];

const LEG_MUSCLES = ['quads', 'hamstrings', 'glutes', 'adductors', 'calves'] as const satisfies readonly Muscle[];

/** The muscles of each group; every muscle is in exactly one. */
export const MUSCLES_OF_GROUP: Readonly<Record<MuscleGroup, readonly Muscle[]>> = {
    chest: ['chest'],
    back: ['lats', 'teres', 'traps', 'lowerBack'],
    shoulders: ['frontDelts', 'sideDelts', 'rearDelts'],
    biceps: ['biceps', 'brachialis'],
    triceps: ['triceps'],
    forearms: ['forearms'],
    abs: ['abs'],
    legs: LEG_MUSCLES,
};

/**
 * What the weekly sets are counted for: the groups, but each leg muscle on its own. The studies measure
 * them one by one (Baz-Valle et al. 2022 the quads, not the legs), and other exercises train each.
 */
export type BodyPart = Exclude<MuscleGroup, 'legs'> | typeof LEG_MUSCLES[number];

/** Every body part in the order it is listed. */
export const BODY_PARTS: readonly BodyPart[] = MUSCLE_GROUPS.flatMap((group): readonly BodyPart[] => (group === 'legs' ? LEG_MUSCLES : [group]));

/**
 * Whether a body part is a single leg muscle rather than a whole group.
 * @param part - The body part
 * @returns True for a leg muscle
 */
export const isLegMuscle = (part: BodyPart): part is typeof LEG_MUSCLES[number] => LEG_MUSCLES.some(muscle => muscle === part);

/**
 * The muscles a body part consists of.
 * @param part - The body part
 * @returns Its muscles, a leg muscle being only itself
 */
export const musclesOfPart = (part: BodyPart): readonly Muscle[] => (isLegMuscle(part) ? [part] : MUSCLES_OF_GROUP[part]);

/**
 * How much of a set a group gets: as much as its most trained muscle. Adding its muscles up
 * would make one set of rows count as almost three sets for the back.
 * @param muscles - The exercise's shares
 * @param group - The group
 * @returns The share, 0 to 1
 */
export const groupShare = (muscles: MuscleShares, group: MuscleGroup): number =>
    Math.max(...MUSCLES_OF_GROUP[group].map(muscle => muscles[muscle] ?? 0));

/**
 * The muscle of a group an exercise trains most, the first of them on a tie.
 * @param muscles - The exercise's shares
 * @param group - The group to look in
 * @returns The muscle, or null when it trains none of the group
 */
export const mainMuscleOf = (muscles: MuscleShares, group: MuscleGroup): Muscle | null => {
    const most = groupShare(muscles, group);
    return most > 0 ? MUSCLES_OF_GROUP[group].find(muscle => muscles[muscle] === most) ?? null : null;
};

/**
 * The group an exercise is filed under: the one it trains most, the first of them on a tie.
 * @param muscles - The exercise's shares
 * @returns The group, or `'other'` when it trains no muscle, as a warm-up or cardio
 */
export const mainGroupOf = (muscles: MuscleShares): MuscleGroup | 'other' => {
    let best: MuscleGroup | 'other' = 'other';
    let bestShare = 0;
    for (const group of MUSCLE_GROUPS) {
        const share = groupShare(muscles, group);
        if (share > bestShare) {
            best = group;
            bestShare = share;
        }
    }
    return best;
};
