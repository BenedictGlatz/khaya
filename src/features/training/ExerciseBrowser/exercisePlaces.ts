// Where each exercise is found: behind a tile, and there under a heading (#511).
import { DEFAULT_SPORT, MUSCLES, MUSCLES_OF_GROUP, MUSCLES_OF_PART, STRETCH_AREAS, isOptionalPart, mainMuscleOf, sportsOf } from '@core/training';
import type { BodyPart, Exercise, Muscle, MuscleGroup, SetsStatus, StretchArea } from '@core/training';
import { GROUPS_OF_AREA, MUSCLE_AREAS } from '../MuscleThumb';
import type { MuscleArea } from '../MuscleThumb';

/** A tile: an area of the body, strength exercises that train no muscle, or another sport. */
export type ExercisePlace = MuscleArea | 'other' | `sport:${string}`;

/** The heading exercises stand under: a muscle, an area to stretch, stretches without one, or none. */
export type SectionKey = Muscle | StretchArea | 'more' | 'all';

/** The exercises under one heading. */
export interface ExerciseSection {
    key: SectionKey;
    exercises: Exercise[];
}

const SPORT_PREFIX = 'sport:';
const areaOfGroup = (group: MuscleGroup): MuscleArea => MUSCLE_AREAS.find(area => GROUPS_OF_AREA[area].includes(group)) ?? 'chest';

/**
 * The tile an exercise is behind.
 * @param exercise - The exercise
 * @returns The place
 */
export const placeOf = ({ sport, group }: Pick<Exercise, 'sport' | 'group'>): ExercisePlace => {
    if (sport !== DEFAULT_SPORT) return `${SPORT_PREFIX}${sport}` as ExercisePlace;
    return group === 'other' ? 'other' : areaOfGroup(group);
};

/**
 * The body parts an area of the body has.
 * @param area - The area
 * @returns Its parts, without the optional ones, whose status is only that they are trained or not
 */
const partsOfArea = (area: MuscleArea): BodyPart[] => {
    const muscles = GROUPS_OF_AREA[area].flatMap(group => MUSCLES_OF_GROUP[group]);
    return (Object.keys(MUSCLES_OF_PART) as BodyPart[]).filter(part => !isOptionalPart(part) && MUSCLES_OF_PART[part].every(muscle => muscles.includes(muscle)));
};

/**
 * The parts of an area that still need sets, those with too few first.
 * @param area - The area
 * @param statusOf - How well each body part is trained
 * @returns The parts; empty when the area has enough
 */
export const needsOf = (area: MuscleArea, statusOf: ReadonlyMap<BodyPart, SetsStatus>): BodyPart[] => {
    const parts = partsOfArea(area);
    return [...parts.filter(part => statusOf.get(part) === 'low'), ...parts.filter(part => statusOf.get(part) === 'trained')];
};

/**
 * The sport of the exercises behind a tile.
 * @param place - The tile
 * @returns The sport, strength training for a part of the body
 */
export const sportOfPlace = (place: ExercisePlace): string => (place.startsWith(SPORT_PREFIX) ? place.slice(SPORT_PREFIX.length) : DEFAULT_SPORT);

/**
 * The tiles below those of the body.
 * @param catalogue - All exercises
 * @param language - The language to sort the user's own sports in
 * @returns Strength exercises without a muscle, if there are any, then the other sports
 */
export const otherPlaces = (catalogue: readonly Exercise[], language: string): ExercisePlace[] => [
    ...sportsOf(catalogue, language).filter(sport => sport !== DEFAULT_SPORT).map(sport => `${SPORT_PREFIX}${sport}` as ExercisePlace),
    ...(catalogue.some(exercise => placeOf(exercise) === 'other') ? ['other' as const] : []),
];

/**
 * The muscle a strength exercise is for: the one it trains most.
 * @param exercise - The exercise
 * @returns The muscle; undefined for other sports and exercises without a muscle
 */
export const muscleOf = ({ sport, group, muscles }: Pick<Exercise, 'sport' | 'group' | 'muscles'>): Muscle | undefined =>
    (sport !== DEFAULT_SPORT || group === 'other' ? undefined : mainMuscleOf(muscles, group) ?? undefined);

const sectionOf = (exercise: Exercise): SectionKey => {
    if (exercise.sport === 'stretching') return exercise.area ?? 'more';
    return muscleOf(exercise) ?? 'all';
};

const SECTION_ORDER: readonly SectionKey[] = [...MUSCLES, ...STRETCH_AREAS, 'more', 'all'];

/**
 * The exercises behind a tile under their headings: by muscle, stretches by where they stretch.
 * @param exercises - The exercises of one tile
 * @returns The headings with exercises, in a fixed order
 */
export const sectionsOf = (exercises: readonly Exercise[]): ExerciseSection[] =>
    SECTION_ORDER.map(key => ({ key, exercises: exercises.filter(exercise => sectionOf(exercise) === key) })).filter(section => section.exercises.length > 0);
