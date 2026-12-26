import { EXERCISE_LIBRARY } from './exerciseLibrary';
import type { LibraryExerciseId } from './exerciseLibrary';
import { mainGroupOf } from './muscleGroups';
import type { MuscleGroup } from './muscleGroups';
import { DEFAULT_SPORT, usualMeasure } from './sports';
import type { Measure, MuscleShares, StoredExercise, StretchArea } from './types';

/** An exercise as the app shows it: from the library, a changed one of it, or the user's own. */
export interface Exercise {
    id: string;
    name: string;
    muscles: MuscleShares;
    /** The group it is filed under, from its shares. */
    group: MuscleGroup | 'other';
    /** One of the app's sports, or one the user named. */
    sport: string;
    measure: Measure;
    /** Whether it is usually done once per side. */
    eachSide?: boolean;
    /** Where a stretch is listed; left out for one without an area and for other sports. */
    area?: StretchArea;
    origin: 'library' | 'changed' | 'own';
}

// What a stored exercise says about its sport and measure, else the library's, else the usual.
const kindOf = (change: StoredExercise | undefined, original?: StoredExercise): Pick<Exercise, 'sport' | 'measure' | 'eachSide' | 'area'> => {
    const sport = change?.sport ?? original?.sport ?? DEFAULT_SPORT;
    const eachSide = change?.eachSide ?? original?.eachSide;
    const area = change?.area ?? original?.area;
    return {
        sport,
        measure: change?.measure ?? original?.measure ?? usualMeasure(sport),
        ...(eachSide === undefined ? {} : { eachSide }),
        ...(area ? { area } : {}),
    };
};

const LIBRARY_IDS: ReadonlySet<string> = new Set(EXERCISE_LIBRARY.map(exercise => exercise.id));

/**
 * Whether an id belongs to an exercise of the library.
 * @param id - The exercise's id
 * @returns True for a library exercise, changed or not
 */
export const isLibraryExercise = (id: string): id is LibraryExerciseId => LIBRARY_IDS.has(id);

/**
 * Every exercise there is: the library with the user's changes laid over it, and their own.
 * @param stored - What the user changed or added
 * @param libraryName - The translated name of a library exercise
 * @param language - The language to sort the names in
 * @returns The exercises by name
 */
export const buildCatalogue = (
    stored: readonly StoredExercise[],
    libraryName: (id: LibraryExerciseId) => string,
    language: string,
): Exercise[] => {
    const changes = new Map(stored.map(exercise => [exercise.id, exercise]));
    const catalogue: Exercise[] = EXERCISE_LIBRARY.map(original => {
        const { id, muscles } = original;
        const change = changes.get(id);
        const shares = change?.muscles ?? muscles;
        return { id, name: change?.name ?? libraryName(id), muscles: shares, group: mainGroupOf(shares), ...kindOf(change, original), origin: change ? 'changed' : 'library' };
    });
    for (const own of stored) {
        const { id, name, muscles } = own;
        if (!isLibraryExercise(id)) catalogue.push({ id, name: name ?? '', muscles, group: mainGroupOf(muscles), ...kindOf(own), origin: 'own' });
    }
    return catalogue.sort((a, b) => a.name.localeCompare(b.name, language));
};
