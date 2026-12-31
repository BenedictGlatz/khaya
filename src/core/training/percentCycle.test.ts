import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import {
    cycleWeekOf, estimatedMax, highestPercentOf, inStepWith, maxForAll, suggestedMax, withCalculationMax, withCycleLength, withCycleWeek, withWeekRepeated,
} from './percentCycle';
import { newPercentProgression } from './progression';
import type { LoggedSet, PlannedExercise, Workout } from './types';

// A Monday; the cycle goes over New Year.
const START = '2026-12-07';
const cycle = newPercentProgression(200, START);
const inWeek = (week: number, day = 0): string => toLocalISODate(addDays(fromLocalISODate(START), (week - 1) * 7 + day));
const workout = (date: string, sets: Partial<LoggedSet>[], exerciseId = 'squat'): Workout => ({
    id: date, date, startedAt: `${date}T10:00:00.000Z`, endedAt: `${date}T11:00:00.000Z`, dayId: 'd', dayName: 'Legs',
    exercises: [{ id: 'e', exerciseId, name: '', rest: 90, sets: sets.map(set => ({ kg: 100, reps: 5, at: 10, ...set })) }],
});

describe('cycleWeekOf', () => {
    it('adds percentage points every week and goes back to the start in the deload week', () => {
        const weeks = [1, 2, 3, 4, 5, 6, 7].map(week => cycleWeekOf(cycle, inWeek(week)));
        expect(weeks.map(({ percent }) => percent)).toEqual([75, 77.5, 80, 82.5, 85, 87.5, 75]);
        expect(weeks.map(({ kg }) => kg)).toEqual([150, 155, 160, 165, 170, 175, 150]);
        expect(weeks.map(({ isDeload }) => isDeload)).toEqual([false, false, false, false, false, false, true]);
    });

    it('changes on the first day of the week, also over New Year', () => {
        expect(cycleWeekOf(cycle, '2026-12-13').week).toBe(1);
        expect(cycleWeekOf(cycle, '2026-12-14').week).toBe(2);
        expect(cycleWeekOf(cycle, '2027-01-03').week).toBe(4);
        expect(cycleWeekOf(cycle, '2027-01-04')).toMatchObject({ week: 5, weekStart: '2027-01-04', cycleStart: START });
    });

    it('changes on the right day when the clocks change', () => {
        const spring = newPercentProgression(100, '2027-03-22');
        expect(cycleWeekOf(spring, '2027-03-28').week).toBe(1);
        expect(cycleWeekOf(spring, '2027-03-29').week).toBe(2);
    });

    it('begins the next cycle with the old max, which is then due', () => {
        expect(cycleWeekOf(cycle, inWeek(7, 6)).isMaxDue).toBe(false);
        expect(cycleWeekOf(cycle, inWeek(8))).toMatchObject({ week: 1, kg: 150, isMaxDue: true, cycleStart: inWeek(8) });
        expect(cycleWeekOf(cycle, inWeek(16))).toMatchObject({ week: 2, isMaxDue: true, cycleStart: inWeek(15) });
    });

    it('counts a day before the cycle as its first week', () => {
        expect(cycleWeekOf(cycle, '2026-12-01')).toMatchObject({ week: 1, weekStart: START });
    });

    it('rounds to the step', () => {
        expect(cycleWeekOf({ ...cycle, max: 143, rounding: 1 }, inWeek(2)).kg).toBe(111);
        expect(cycleWeekOf({ ...cycle, max: 143, rounding: 5 }, inWeek(2)).kg).toBe(110);
    });

    it('goes past 100 percent when it is planned so', () => {
        const steep = { ...cycle, start: 90, increase: 5, weeks: 4 };
        expect(highestPercentOf(steep)).toBe(105);
        expect(cycleWeekOf(steep, inWeek(4)).kg).toBe(210);
        expect(highestPercentOf(cycle)).toBe(87.5);
    });
});

describe('moving a cycle', () => {
    it('goes back to a missed week, and starts again', () => {
        const back = withCycleWeek(cycle, 3, inWeek(5, 2));
        expect(cycleWeekOf(back, inWeek(5, 2)).week).toBe(3);
        expect(cycleWeekOf(back, inWeek(6)).week).toBe(4);
        expect(cycleWeekOf(withCycleWeek(cycle, 1, inWeek(5, 2)), inWeek(5))).toMatchObject({ week: 1, isMaxDue: false });
    });

    it('does this week once more next week, and only once', () => {
        const repeated = withWeekRepeated(cycle, true, inWeek(3, 4));
        expect([3, 4, 5].map(week => cycleWeekOf(repeated, inWeek(week)).week)).toEqual([3, 3, 4]);
        expect(cycleWeekOf(repeated, inWeek(3)).isRepeated).toBe(true);
        expect(cycleWeekOf(repeated, inWeek(4)).isRepeated).toBe(false);
        const twice = withWeekRepeated(repeated, true, inWeek(4));
        expect([4, 5, 6].map(week => cycleWeekOf(twice, inWeek(week)).week)).toEqual([3, 3, 4]);
        const undone = withWeekRepeated(repeated, false, inWeek(3));
        expect(cycleWeekOf(undone, inWeek(4)).week).toBe(4);
    });

    it('keeps the week when the cycle gets longer or shorter', () => {
        expect(cycleWeekOf(withCycleLength(cycle, 8, inWeek(5)), inWeek(5)).week).toBe(5);
        expect(cycleWeekOf(withCycleLength(cycle, 4, inWeek(5)), inWeek(5))).toMatchObject({ week: 4, isDeload: false });
        expect(cycleWeekOf(withCycleLength(cycle, 4, inWeek(7)), inWeek(7))).toMatchObject({ week: 5, isDeload: true, isMaxDue: false });
    });

    it('keeps asking for the max while the new cycle is moved, until it is given', () => {
        const later = withCycleWeek(cycle, 2, inWeek(8));
        expect(cycleWeekOf(later, inWeek(8))).toMatchObject({ week: 2, isMaxDue: true });
        expect(cycleWeekOf(withCycleLength(cycle, 4, inWeek(8)), inWeek(8))).toMatchObject({ week: 1, isMaxDue: true });
        const confirmed = withCalculationMax(cycle, 205, inWeek(9));
        expect(cycleWeekOf(confirmed, inWeek(9))).toMatchObject({ week: 2, isMaxDue: false });
        expect(confirmed).toMatchObject({ max: 205, from: inWeek(8) });
    });
});

describe('the calculation max', () => {
    it('is estimated by Epley from up to ten reps', () => {
        expect(estimatedMax(150, 5)).toBe(175);
        expect(estimatedMax(180, 1)).toBe(180);
        expect(estimatedMax(90, 10)).toBeCloseTo(120);
        expect([estimatedMax(90, 11), estimatedMax(null, 5), estimatedMax(0, 5), estimatedMax(90, 0)]).toEqual([null, null, null, null]);
    });

    it('is suggested from the best confirmed set of the last cycle alone', () => {
        const history = [
            workout('2026-12-06', [{ kg: 250 }]),
            workout(inWeek(2), [{ kg: 155, reps: 5 }]),
            workout(inWeek(6), [{ kg: 175, reps: 5 }, { kg: 190, at: null }, { kg: 170, reps: 12 }]),
            workout(inWeek(6, 1), [{ kg: 300 }], 'bench'),
            workout(inWeek(8), [{ kg: 220 }]),
        ];
        expect(suggestedMax(cycle, 'squat', history, inWeek(8))).toBe(205);
        expect(suggestedMax(cycle, 'squat', [], inWeek(8))).toBeNull();
        // Two cycles later the sets of the first one are too old.
        expect(suggestedMax(cycle, 'squat', history.slice(0, 4), inWeek(15))).toBeNull();
    });

    it('looks at the whole cycle when a week was repeated', () => {
        const repeated = withWeekRepeated(cycle, true, inWeek(3));
        expect(suggestedMax(repeated, 'squat', [workout(inWeek(1), [{ kg: 150, reps: 5 }])], inWeek(9))).toBe(175);
    });
});

describe('several exercises', () => {
    const planned = (id: string, more: Partial<PlannedExercise> = {}): PlannedExercise => ({ id, exerciseId: id, sets: 3, reps: 5, drops: 0, progression: cycle, ...more });

    it('moves those in the same week of an equally long cycle together', () => {
        const move = inStepWith(cycle, inWeek(3), other => withCycleWeek(other, 1, inWeek(3)));
        expect(move(planned('bench', { progression: { ...cycle, max: 100 } })).progression).toMatchObject({ max: 100, from: inWeek(3) });
        for (const other of [planned('a', { progression: { ...cycle, weeks: 5 } }), planned('b', { progression: { ...cycle, from: inWeek(2) } }), planned('c', { progression: undefined })]) {
            expect(move(other)).toBe(other);
        }
    });

    it('gives a new max to the same exercise with the same one', () => {
        const change = maxForAll(planned('squat'), 210, inWeek(8));
        expect(change(planned('light', { exerciseId: 'squat' })).progression).toMatchObject({ max: 210, from: inWeek(8) });
        for (const other of [planned('bench'), planned('light', { exerciseId: 'squat', progression: { ...cycle, max: 150 } })]) expect(change(other)).toBe(other);
    });
});
