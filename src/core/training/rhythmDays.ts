// Which days a rhythm makes training and rest days, for calories and water (ADR 0060).
import type { AverageDay, DayType } from '@core/calculations/activityWeek';
import type { ISODate } from '@core/storage/types';
import { daysBetween, fromLocalISODate } from '@core/utils/dates';
import { cycleLength, nextInRhythm } from './schedule';
import type { TrainingSplit, Workout } from './types';

/** The days as the rhythm of the plan in use has them. */
export interface RhythmDays {
    /** The kind of a day: as trained up to now, as the rhythm goes on from today. */
    typeOn: (date: ISODate) => DayType;
    /** Its average day, for what is about no single day. */
    average: AverageDay;
}

/**
 * The training and rest days of a rhythm.
 * @param split - The split trained at the moment, or null without one
 * @param workouts - Every workout, the oldest first
 * @param today - Today
 * @returns The days, or null when no rhythm decides them
 */
export const rhythmDaysOf = (split: TrainingSplit | null, workouts: readonly Workout[], today: ISODate): RhythmDays | null => {
    const next = split?.rhythm ? nextInRhythm(split, workouts, today) : null;
    if (!split || !next) return null;
    const length = cycleLength(split);
    const trainedOn = new Set(workouts.map(workout => workout.date));

    // The place of each training in one round of the rhythm that starts with the next one.
    const nextIndex = split.days.indexOf(next.day);
    const trainingPlaces = new Set<number>();
    let place = 0;
    for (const day of [...split.days.slice(nextIndex), ...split.days.slice(0, nextIndex)]) {
        trainingPlaces.add(place);
        place += 1 + (day.restAfter ?? 0);
    }

    const typeOn = (date: ISODate): DayType => {
        if (trainedOn.has(date)) return 'training';
        // Before the next training there is only rest, also on past days without a workout.
        if (date < next.date) return 'rest';
        const ahead = daysBetween(fromLocalISODate(next.date), fromLocalISODate(date));
        return trainingPlaces.has(ahead % length) ? 'training' : 'rest';
    };
    return { typeOn, average: { trainingShare: split.days.length / length } };
};
