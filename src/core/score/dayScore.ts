// The score of a day, 0 to 100, out of the cards (#564, ADR 0082). Pure: it reads and stores nothing, `@core/dayPoints` does.
import type { ReferencePerson } from '@core/calculations';
import { DAY_SCORE_TENTHS, MAX_TENTHS_WITHOUT_ENTRIES, TENTHS_PER_POINT } from '@core/constants/dayScore';
import type { ISODate } from '@core/storage/types';
import { foodResult } from './foodScore';
import type { FoodDay } from './foodScore';
import { activityResult } from './movementScore';
import type { MovementDay } from './movementScore';
import { clampShare, shareOut, tenthsOf } from './scoreParts';
import type { ScorePart } from './scoreParts';
import { sleepResult } from './sleepScore';
import type { Nights } from './sleepScore';

/** Everything a day's score is worked out from. */
export interface DayScoreInput {
    date: ISODate;
    person: ReferencePerson;
    movement: MovementDay;
    food: FoodDay;
    /** The nights by the day of waking up, at least those of the last week; null when the sleep card is switched off. */
    nights: Nights | null;
    /** What the heart card gives of its points, 0 to 1; null when it is switched off or does not exist. */
    heart: number | null;
    /** What the contacts card gives of its points, 0 to 1; null when it is switched off or does not exist. */
    contacts: number | null;
    /** Whether anything was smoked; null when nothing records it. */
    hasSmoked: boolean | null;
    /** What alcohol leaves of the points, 0 to 1; null when nothing records it. */
    alcoholFactor: number | null;
    /** False on a day nothing was entered or measured on, which then gives little (#577); counts as true when left out. */
    hasEntries?: boolean;
}

/** A day's score. */
export interface DayScore {
    /** The points of the day, whole, 0 to 100. */
    total: number;
    /** What they would have been without smoking and alcohol. */
    earned: number;
    /** Movement, food, sleep and contacts, each with what it consists of. They add up to `earned`, before rounding, but on a day without entries. */
    parts: ScorePart[];
}

/**
 * The score of a day.
 * @param input - What the cards know about the day
 * @returns The points, and those of every part
 */
export const dayScore = (input: DayScoreInput): DayScore => {
    const { date, person, movement, food, nights, heart, contacts, hasSmoked, alcoholFactor, hasEntries = true } = input;
    const parts = shareOut([
        { key: 'movement', parts: [activityResult(date, movement), { key: 'heart', share: heart }] },
        foodResult(food, person),
        sleepResult(date, nights, person.age),
        { key: 'contacts', share: contacts },
    ], DAY_SCORE_TENTHS);

    const earned = Math.min(tenthsOf(parts), hasEntries ? DAY_SCORE_TENTHS : MAX_TENTHS_WITHOUT_ENTRIES) / TENTHS_PER_POINT;
    const factor = hasSmoked ? 0 : clampShare(alcoholFactor ?? 1);
    return { total: Math.round(earned * factor), earned: Math.round(earned), parts };
};
