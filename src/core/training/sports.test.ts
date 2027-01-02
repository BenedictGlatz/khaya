import { asMeasured, measuredSplit, sportsOf, usualMeasure } from './sports';
import { plannedMinutes } from './rounds';
import type { PlannedExercise, TrainingDay } from './types';
import { countSets, weeklySets } from './weeklySets';
import { asQuickWorkout, bestSetOf, doneAmounts, finishWorkout, mainMetric, progressOf, startWorkout, withRoundsToggled, withSetAdded, withSetChanged, withSetToggled } from './workouts';
import { runningRest } from './workoutFlow';
import { restOf } from './rest';

const NOW = new Date(2026, 11, 25, 18, 0);
const bag: PlannedExercise = { id: 'bag', exerciseId: 'heavyBag', sets: 3, reps: 0, drops: 0, seconds: 180 };
const run: PlannedExercise = { id: 'run', exerciseId: 'treadmill', sets: 1, reps: 0, drops: 0, seconds: 1200 };
const squat: PlannedExercise = { id: 'squat', exerciseId: 'squat', sets: 2, reps: 8, drops: 0 };
const day: TrainingDay = { id: 'd', name: 'Mixed', exercises: [bag, run, squat] };
const start = (exercises = day.exercises) => startWorkout({ ...day, exercises }, [], entry => ({
    name: entry.exerciseId, rest: restOf(entry, {}), measure: entry === bag ? 'rounds' : entry === run ? 'minutes' : 'sets',
}), NOW);

describe('sports', () => {
    it('are the app\'s, then the user\'s own by name', () => {
        expect(sportsOf([{ sport: 'Yoga' }, { sport: 'boxing' }, { sport: 'Climbing' }, { sport: 'Yoga' }], 'en')).toEqual(['strength', 'cardio', 'boxing', 'stretching', 'Climbing', 'Yoga']);
        expect(['strength', 'cardio', 'boxing', 'stretching', 'Yoga'].map(usualMeasure)).toEqual(['sets', 'minutes', 'rounds', 'holds', 'minutes']);
    });
});

describe('planned by time', () => {
    it('gets usual values where a plan has none, and keeps its own', () => {
        const old = { ...run, sets: 0, seconds: undefined };
        expect(asMeasured(old, 'minutes')).toMatchObject({ sets: 1, reps: 0, seconds: 1200 });
        expect(asMeasured({ ...squat, sets: 4 }, 'rounds')).toMatchObject({ sets: 4, reps: 0, seconds: 180 });
        expect(asMeasured(bag, 'rounds')).toBe(bag);
        expect(asMeasured(bag, 'sets')).not.toHaveProperty('seconds');
        expect(measuredSplit({ id: 's', name: '', createdAt: '', days: [day] }, id => (id === 'squat' ? 'sets' : 'rounds')).days[0]?.exercises).toEqual(day.exercises);
    });

    it('counts as minutes, not as sets of a muscle', () => {
        expect(plannedMinutes(day.exercises)).toBe(31);
        expect(countSets(day.exercises)).toEqual({ sets: 2, drops: 0 });
        const chest = weeklySets({ days: [day] }, () => ({ chest: 1 })).find(part => part.part === 'chest');
        expect(chest?.sets).toBe(2);
    });

    it('rests a minute between rounds and not after a session', () => {
        expect([restOf(bag, {}), restOf({ ...bag, restSeconds: 90 }, {}), restOf(run, {})]).toEqual([60, 90, 0]);
        expect(runningRest(withSetToggled(start(), 'run', 0, NOW))).toBeNull();
        expect(runningRest(withSetToggled(start(), 'bag', 0, NOW))?.endsAt).toBe(NOW.getTime() + 60000);
    });
});

describe('logged by time', () => {
    it('takes the planned time, and a changed one for the open rounds too', () => {
        const workout = start();
        expect(workout.exercises[0]?.sets).toEqual(Array(3).fill({ kg: null, reps: 0, seconds: 180, at: null }));
        expect(withSetChanged(workout, 'bag', 1, { seconds: 120 }).exercises[0]?.sets.map(set => set.seconds)).toEqual([180, 120, 120]);
    });

    it('ticks all rounds at once, and opens them again', () => {
        const ticked = withRoundsToggled(start(), 'bag', NOW);
        expect(ticked.exercises[0]?.sets.every(set => set.at === 0)).toBe(true);
        expect(withRoundsToggled(ticked, 'bag', NOW).exercises[0]?.sets.every(set => set.at === null)).toBe(true);
    });

    it('does not take distance and heart rate over to another one', () => {
        const ran = withSetChanged(start(), 'run', 0, { km: 5, bpm: 140 });
        expect(withSetAdded(ran, 'run').exercises[1]?.sets[1]).toEqual({ kg: null, reps: 0, seconds: 1200, at: null });
    });

    it('is looked back at in minutes', () => {
        const done = asQuickWorkout(withSetChanged(start(), 'run', 0, { km: 5 }));
        expect(doneAmounts(done)).toEqual({ sets: 2, rounds: 3, minutes: 31 });
        const points = progressOf([done], 'treadmill');
        expect(points[0]).toMatchObject({ minutes: 20, km: 5 });
        expect(mainMetric(points)).toBe('minutes');
        expect(mainMetric(progressOf([done], 'squat'))).toBe('reps');
        const longer = finishWorkout(withSetToggled(start([{ ...run, seconds: 1800 }]), 'run', 0, NOW))!;
        expect(bestSetOf(progressOf([done, longer], 'treadmill'))?.set.seconds).toBe(1800);
    });
});
