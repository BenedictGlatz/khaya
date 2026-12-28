// Trainings on two days in a row that both demand the same muscle a lot (ADR 0073).
import { loadsOfDay } from './endurance';
import type { Exercise } from './exerciseCatalogue';
import { BODY_PARTS, MUSCLES_OF_PART } from './muscleGroups';
import type { BodyPart } from './muscleGroups';
import { unitsOnWeekday } from './dayPlan';
import { cycleLength, rhythmGroups } from './schedule';
import type { TrainingDay, TrainingSplit } from './types';

const DAYS_IN_WEEK = 7;
// What a training has to ask of a muscle to tire it: four sets, or twelve minutes of hard boxing. An assumption, like the steps
// of the load in `endurance.ts`.
const TIRING_LOAD = 24;

/** Two trainings on days in a row, and the body part both demand the most. */
export interface BackToBack {
    /** The same for as long as these two follow one another, for closing the hint for good. */
    key: string;
    first: TrainingDay;
    second: TrainingDay;
    /** The weekday of the first as a `Date.getDay()` number; null in a rhythm. */
    weekday: number | null;
    part: BodyPart;
}

type Neighbours = Pick<BackToBack, 'first' | 'second' | 'weekday'>;

const pairs = (firsts: readonly TrainingDay[], seconds: readonly TrainingDay[], weekday: number | null): Neighbours[] =>
    firsts.flatMap(first => seconds.map(second => ({ first, second, weekday })));

const neighboursOf = (split: TrainingSplit): Neighbours[] => {
    if (!split.rhythm) {
        return Array.from({ length: DAYS_IN_WEEK }, (_, weekday) =>
            pairs(unitsOnWeekday(split, weekday), unitsOnWeekday(split, (weekday + 1) % DAYS_IN_WEEK), weekday)).flat();
    }
    const groups = rhythmGroups(split.days);
    // A rhythm of one day has no other one beside it.
    if (cycleLength(split) < 2) return [];
    // After the last day the rhythm starts over.
    return groups.flatMap((group, index) => ((group[0].restAfter ?? 0) > 0 ? [] : pairs(group, groups[(index + 1) % groups.length] ?? [], null)));
};

/**
 * Where a plan has two days in a row that demand the same body part a lot, at least one of them by endurance: how to spread sets alone
 * is up to the user, as ever.
 * @param split - The plan
 * @param exercises - All exercises by id
 * @returns The pairs, the most demanding first
 */
export const backToBack = (split: TrainingSplit, exercises: ReadonlyMap<string, Exercise>): BackToBack[] => {
    const loads = new Map(split.days.map(day => [day.id, loadsOfDay(day, exercises)]));
    const found = neighboursOf(split).flatMap(({ first, second, weekday }) => {
        const [before, after] = [loads.get(first.id), loads.get(second.id)];
        const shared = BODY_PARTS.flatMap(part => MUSCLES_OF_PART[part].flatMap(muscle => {
            const [one, other] = [before?.get(muscle), after?.get(muscle)];
            if (!one || !other || one.endurance + other.endurance === 0) return [];
            const load = Math.min(one.all, other.all);
            return load >= TIRING_LOAD ? [{ part, load }] : [];
        })).sort((a, b) => b.load - a.load)[0];
        return shared ? [{ key: `${first.id}>${second.id}`, first, second, weekday, ...shared }] : [];
    });
    return found.sort((a, b) => b.load - a.load).map(({ load: _load, ...pair }) => pair);
};
