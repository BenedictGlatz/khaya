// Which days a rhythm makes training and rest days, for calories and water (ADR 0060).
import type { AverageDay, DayType } from '@core/calculations/activityWeek';
import type { ISODate } from '@core/storage/types';
import { cycleLength, rhythmGroups, rhythmStepOn } from './schedule';
import type { TrainingSplit, Workout } from './types';

/** The days as the rhythm of the plan in use has them. */
export interface RhythmDays {
    /** The kind of a day: as the rhythm has it, or as trained. */
    typeOn: (date: ISODate) => DayType;
    /** Its average day, for what is about no single day. */
    average: AverageDay;
}

/**
 * The training and rest days of a rhythm.
 * @param split - The split trained at the moment, or null without one
 * @param workouts - Every workout
 * @returns The days, or null when no rhythm decides them
 */
export const rhythmDaysOf = (split: TrainingSplit | null, workouts: readonly Workout[]): RhythmDays | null => {
    if (!split?.rhythm || split.days.length === 0) return null;
    const trainedOn = new Set(workouts.map(workout => workout.date));
    return {
        // A workout on a rest day makes it a training day; one that is not logged changes nothing.
        typeOn: date => (trainedOn.has(date) || rhythmStepOn(split, date)?.rest === 0 ? 'training' : 'rest'),
        average: { trainingShare: rhythmGroups(split.days).length / cycleLength(split) },
    };
};
