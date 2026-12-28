// What a sport trains and how strenuous it is, for exercises that do not say so themselves (ADR 0073).
import type { Exercise } from './exerciseCatalogue';
import { isLibrarySport } from './sports';
import type { LibrarySport } from './sports';
import type { Effort, Measure, TrainingKind } from './types';

/** What a sport trains above all, and how strenuous it mostly is. */
export interface SportKind {
    trains: TrainingKind;
    effort: Effort;
}

const LIBRARY_KINDS: Readonly<Record<LibrarySport, SportKind>> = {
    strength: { trains: 'strength', effort: 'medium' },
    cardio: { trains: 'endurance', effort: 'medium' },
    boxing: { trains: 'endurance', effort: 'hard' },
    stretching: { trains: 'mobility', effort: 'easy' },
};

/**
 * Whether an exercise is one session of minutes or some rounds, and neither sets nor holds.
 * @param measure - Its measure
 * @returns True for minutes and rounds
 */
export const isByMinutes = (measure: Measure): boolean => measure === 'minutes' || measure === 'rounds';

/**
 * What an exercise trains that does not say so: as its sport, and in a sport the user named endurance when it goes by minutes.
 * @param sport - Its sport
 * @param measure - Its measure
 * @returns The kind
 */
export const usualKind = (sport: string, measure: Measure): SportKind =>
    (isLibrarySport(sport) ? LIBRARY_KINDS[sport] : { trains: isByMinutes(measure) ? 'endurance' : 'strength', effort: 'medium' });

/**
 * What a new exercise of a sport starts with: as the sport's other exercises have it, so that the user says it only once.
 * @param catalogue - All exercises
 * @param sport - The sport
 * @param measure - The measure of the new exercise
 * @returns The kind; for a sport of the app the app's own
 */
export const kindOfSport = (catalogue: readonly Pick<Exercise, 'sport' | 'trains' | 'effort'>[], sport: string, measure: Measure): SportKind => {
    if (isLibrarySport(sport)) return LIBRARY_KINDS[sport];
    const other = catalogue.find(exercise => exercise.sport === sport);
    return other ? { trains: other.trains, effort: other.effort } : usualKind(sport, measure);
};

/**
 * Whether the minutes of an exercise count as endurance.
 * @param exercise - The exercise
 * @returns True for minutes and rounds of endurance, or of both
 */
export const isEndurance = ({ trains, measure }: Pick<Exercise, 'trains' | 'measure'>): boolean =>
    isByMinutes(measure) && (trains === 'endurance' || trains === 'both');
