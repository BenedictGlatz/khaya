import { doneSeconds, plannedMinutes, roundTimes, runningRest, startTimer, timerView } from '.';
import type { LoggedSet, PlannedExercise, Workout } from '.';

const MINUTE = 60;
const START = new Date(2027, 0, 2, 18, 0);
const round = (at: number | null = null): LoggedSet => ({ kg: null, reps: 0, seconds: 3 * MINUTE, at });
const workout = (sets: LoggedSet[], withPartner = true): Workout => ({
    id: 'w', date: '2027-01-02', startedAt: START.toISOString(), endedAt: null, dayId: 'd', dayName: 'Boxing',
    exercises: [{ id: 'bag', exerciseId: 'heavyBag', name: 'Bag', rest: 30, measure: 'rounds', ...(withPartner ? { withPartner: true as const } : {}), sets }],
});

describe('roundTimes', () => {
    it('counts the breaks between the rounds, but none after the last', () => {
        expect(roundTimes([180, 180, 180], 60)).toEqual({ work: 540, breaks: 120 });
        expect(roundTimes([1200], 60)).toEqual({ work: 1200, breaks: 0 });
        expect(roundTimes([], 60)).toEqual({ work: 0, breaks: 0 });
    });

    it('counts the partner\'s rounds and every change in a pair', () => {
        // Mine, change, theirs, change, mine, change, theirs.
        expect(roundTimes([180, 180], 30, true)).toEqual({ work: 360, breaks: 360 + 90 });
    });
});

describe('the time of a training', () => {
    it('includes the breaks, planned and done', () => {
        const bag: PlannedExercise = { id: 'e', exerciseId: 'heavyBag', sets: 3, reps: 0, drops: 0, seconds: 180 };
        expect(plannedMinutes([bag])).toBe(11);
        expect(plannedMinutes([{ ...bag, restSeconds: 30, withPartner: true }])).toBe(20.5);
        expect(workout([round(180), round(600), round()], false).exercises.map(doneSeconds)).toEqual([390]);
        expect(workout([round(180), round(600), round()]).exercises.map(doneSeconds)).toEqual([360 + 360 + 90]);
    });
});

describe('training in a pair', () => {
    it('lets the partner do a round after each of one\'s own', () => {
        const timer = startTimer(workout([round(), round()]), 'bag', 0, 0);
        expect(timer.phases.map(({ kind, set, seconds }) => [kind, set, seconds])).toEqual([
            ['work', 0, 180], ['rest', 0, 30], ['partner', 0, 180], ['rest', 1, 30], ['work', 1, 180], ['rest', 1, 30], ['partner', 1, 180],
        ]);
        expect(timerView(timer, 0).next).toMatchObject({ kind: 'partner', set: 0 });
        expect(timerView(timer, 220_000)).toMatchObject({ phase: { kind: 'partner' }, next: { kind: 'work', set: 1 } });
    });

    it('waits for the partner too when the rounds are ticked off by hand', () => {
        expect(runningRest(workout([round(180), round()]))?.seconds).toBe(240);
        expect(runningRest(workout([round(180), round()], false))?.seconds).toBe(30);
    });
});
