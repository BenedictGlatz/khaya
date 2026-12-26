import { doneUnits, unitsOn, unitsOnWeekday, withSameDay, withUnitsOn } from './dayPlan';
import { cycleLength, rhythmSteps, timesPerWeek } from './schedule';
import type { TrainingDay, TrainingSplit, Workout } from './types';

const TUESDAY = '2026-12-22';
const day = (id: string, more: Partial<TrainingDay> = {}): TrainingDay => ({ id, name: id, exercises: [], ...more });
const split = (days: TrainingDay[], more: Partial<TrainingSplit> = {}): TrainingSplit => ({ id: 's', name: '', createdAt: `${TUESDAY}T08:00:00`, days, ...more });
const workout = (id: string, dayId: string, more: Partial<Workout> = {}): Workout =>
    ({ id, date: TUESDAY, startedAt: '', endedAt: 'then', dayId, dayName: dayId, exercises: [], ...more });
const ids = (days: readonly { id: string }[]): string[] => days.map(({ id }) => id);

describe('trainings of a weekday', () => {
    const plan = split([day('run', { weekdays: [2] }), day('box', { weekdays: [2, 5] }), day('abs'), day('stretch'), day('legs')]);

    it('come in the order of the plan until the user sets another', () => {
        expect(ids(unitsOn(plan, TUESDAY))).toEqual(['run', 'box']);
        const swapped = withUnitsOn(plan, 2, ['box', 'run']);
        expect(ids(unitsOn(swapped, TUESDAY))).toEqual(['box', 'run']);
        expect(ids(unitsOnWeekday(swapped, 5))).toEqual(['box']);
    });

    it('are four at most, and none make a rest day', () => {
        const full = withUnitsOn(plan, 2, ['run', 'box', 'abs', 'stretch', 'legs']);
        expect(ids(unitsOn(full, TUESDAY))).toEqual(['run', 'box', 'abs', 'stretch']);
        expect(full.days[4]?.weekdays).toEqual([]);
        expect(unitsOn(withUnitsOn(full, 2, []), TUESDAY)).toEqual([]);
    });
});

describe('trainings of a rhythm on the same day', () => {
    const plan = split([day('push', { restAfter: 1 }), day('box'), day('stretch', { restAfter: 1 }), day('legs')], { rhythm: true });

    it('take one day of the rhythm and share the rest after it', () => {
        expect(cycleLength(plan)).toBe(6);
        const joined = withSameDay(plan, 'stretch', true);
        expect(cycleLength(joined)).toBe(5);
        expect(joined.days.map(({ restAfter }) => restAfter)).toEqual([1, 1, undefined, undefined]);
        expect(rhythmSteps(joined).map(step => [step.day.id, step.rest, step.also?.length ?? 0])).toEqual([['push', 0, 0], ['push', 1, 0], ['box', 0, 1], ['box', 1, 0], ['legs', 0, 0]]);
        expect(ids(unitsOn(joined, '2026-12-24'))).toEqual(['box', 'stretch']);
        expect(unitsOn(joined, '2026-12-25')).toEqual([]);
        expect(joined.days.map(unit => timesPerWeek(joined, unit))).toEqual([1.4, 1.4, 1.4, 1.4]);
        expect(cycleLength(withSameDay(joined, 'stretch', false))).toBe(6);
    });

    it('stay as they are for the first one and on a full day', () => {
        expect(withSameDay(plan, 'push', true)).toBe(plan);
        const full = split([day('a'), day('b', { sameDay: true }), day('c', { sameDay: true }), day('d', { sameDay: true }), day('e')], { rhythm: true });
        expect(withSameDay(full, 'e', true)).toBe(full);
    });
});

describe('doneUnits', () => {
    const units = [day('box'), day('stretch')];

    it('gives a workout to its own training first, another one to the next open', () => {
        const done = doneUnits(units, [workout('w1', 'legs'), workout('w2', 'box')], TUESDAY);
        expect(done.map(unit => unit.workout?.id)).toEqual(['w2', 'w1']);
    });

    it('counts neither one under way nor one of another day', () => {
        const done = doneUnits(units, [workout('w1', 'box', { endedAt: null }), workout('w2', 'box', { date: '2026-12-21' })], TUESDAY);
        expect(done.every(unit => unit.workout === null)).toBe(true);
    });
});
