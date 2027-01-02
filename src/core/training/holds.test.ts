import { EXERCISE_LIBRARY } from './exerciseLibrary';
import { finishedBetween, startTimer, timerView, withPauseToggled, withSetSkipped } from './holdTimer';
import { asMeasured, withSetUnit } from './sports';
import { plannedMinutes } from './rounds';
import { countSets, weeklySets } from './weeklySets';
import { asQuickWorkout, doneAmounts, mainMetric, progressOf, startWorkout, withSetAdded, withSetRemoved, withSetToggled } from './workouts';
import { restOf } from './rest';
import { planExercise } from './splits';
import { STRETCH_AREAS } from './types';
import type { PlannedExercise } from './types';

const NOW = new Date(2026, 11, 26, 18, 0);
const hip: PlannedExercise = { id: 'hip', exerciseId: 'hipFlexorStretch', sets: 2, reps: 0, drops: 0, seconds: 45, by: 'time' };
const plank: PlannedExercise = { id: 'plank', exerciseId: 'planks', sets: 3, reps: 0, drops: 0, seconds: 60, by: 'time' };
const swings: PlannedExercise = { id: 'swings', exerciseId: 'legSwings', sets: 2, reps: 12, drops: 0 };
const workout = startWorkout({ id: 'd', name: 'Stretching', exercises: [hip, swings] }, [], entry => ({
    name: entry.exerciseId, rest: restOf(entry, {}), measure: entry === hip ? 'holds' : 'sets', eachSide: true,
}), NOW);

describe('reps or time', () => {
    it('is the exercise\'s unless the entry chose', () => {
        const fresh: PlannedExercise = { id: 'n', exerciseId: 'pigeonPose', sets: 0, reps: 0, drops: 0 };
        expect(asMeasured(fresh, 'holds')).toMatchObject({ sets: 2, seconds: 30, by: 'time' });
        expect(asMeasured(hip, 'holds')).toBe(hip);
        // A plank chosen by time stays so although the exercise counts reps; boxing has no choice.
        expect(asMeasured(plank, 'sets')).toBe(plank);
        expect(asMeasured({ ...swings, by: 'reps' }, 'rounds')).toMatchObject({ seconds: 180 });
    });

    it('switches back and forth, sets and rest staying', () => {
        const reps = withSetUnit({ ...hip, restSeconds: 20 }, 'reps');
        expect(reps).toEqual({ id: 'hip', exerciseId: 'hipFlexorStretch', sets: 2, reps: 10, drops: 0, by: 'reps', restSeconds: 20 });
        expect(asMeasured(reps, 'holds')).toBe(reps);
        expect(withSetUnit(reps, 'time')).toMatchObject({ sets: 2, reps: 0, seconds: 30, by: 'time' });
    });

    it('counts holds as sets of the muscle, not as minutes', () => {
        expect(countSets([hip, plank])).toEqual({ sets: 5, drops: 0 });
        expect(plannedMinutes([hip, plank])).toBe(0);
        const abs = weeklySets({ days: [{ id: 'd', name: '', exercises: [plank], weekdays: [1, 3] }] }, () => ({ abs: 1 })).find(({ part }) => part === 'abs');
        expect(abs?.sets).toBe(6);
        expect(restOf(hip, {})).toBe(10);
        // A stretch rests as short by reps.
        expect(restOf(withSetUnit(hip, 'reps'), {})).toBe(10);
        expect(restOf(swings, {})).toBe(10);
        const own = planExercise({ id: 'own-1', group: 'other', sport: 'stretching', measure: 'sets' });
        expect(restOf(own, {})).toBe(10);
    });

    it('has every stretch of the library in an area', () => {
        const stretches = EXERCISE_LIBRARY.filter(exercise => 'area' in exercise);
        expect(stretches).toHaveLength(12);
        expect(new Set(stretches.map(({ area }) => area))).toEqual(new Set(STRETCH_AREAS));
    });
});

describe('sides', () => {
    it('are confirmed one by one, left first, and added and removed together', () => {
        expect(workout.exercises[0]?.sets.map(set => set.side)).toEqual(['left', 'right', 'left', 'right']);
        expect(withSetAdded(workout, 'swings').exercises[1]?.sets).toHaveLength(6);
        expect(withSetRemoved(workout, 'swings').exercises[1]?.sets).toHaveLength(2);
        expect(doneAmounts(asQuickWorkout(workout))).toEqual({ sets: 4, rounds: 0, minutes: 0 });
    });

    it('are one set again next time, and progress in seconds', () => {
        const done = asQuickWorkout(workout);
        const again = startWorkout({ id: 'd', name: '', exercises: [swings] }, [done], () => ({ name: '', rest: 0, eachSide: true }), NOW);
        expect(again.exercises[0]?.sets.map(set => [set.side, set.reps])).toEqual([['left', 12], ['right', 12], ['left', 12], ['right', 12]]);
        const points = progressOf([done], 'hipFlexorStretch');
        expect(points[0]).toMatchObject({ seconds: 45, minutes: 0 });
        expect(mainMetric(points)).toBe('seconds');
    });
});

describe('holdTimer', () => {
    const start = NOW.getTime();
    const at = (seconds: number): number => start + seconds * 1000;
    const timer = startTimer(workout, 'hip', 0, start);

    it('goes through the sides with the rest between them', () => {
        expect(timer.phases.map(({ kind, set, seconds }) => [kind, set, seconds])).toEqual([
            ['work', 0, 45], ['rest', 1, 10], ['work', 1, 45], ['rest', 2, 10], ['work', 2, 45], ['rest', 3, 10], ['work', 3, 45],
        ]);
        expect(timerView(timer, at(13))).toMatchObject({ phase: { set: 0 }, next: { set: 1 }, secondsLeft: 32, totalLeft: 197 });
        expect(timerView(timer, at(50))).toMatchObject({ phase: { kind: 'rest', set: 1 }, next: { set: 1 }, secondsLeft: 5, progress: 0.5 });
        expect(timerView(timer, at(210))).toMatchObject({ phase: null, totalLeft: 0 });
    });

    it('leaves out sets done already', () => {
        expect(startTimer(withSetToggled(workout, 'hip', 1, NOW), 'hip', 0, start).phases.filter(({ kind }) => kind === 'work').map(({ set }) => set)).toEqual([0, 2, 3]);
    });

    it('catches up on everything that ran out while the phone was locked', () => {
        expect(finishedBetween(timer, at(44), at(45)).map(({ set }) => set)).toEqual([0]);
        expect(finishedBetween(timer, at(45), at(60))).toEqual([]);
        expect(finishedBetween(timer, at(10), at(500)).map(({ set }) => set)).toEqual([0, 1, 2, 3]);
    });

    it('stands still while paused', () => {
        const paused = withPauseToggled(timer, at(13));
        expect(timerView(paused, at(90)).secondsLeft).toBe(32);
        expect(timerView(withPauseToggled(paused, at(90)), at(91)).secondsLeft).toBe(31);
    });

    it('skips to the next set, and back to the start of this one or the one before', () => {
        expect(timerView(withSetSkipped(timer, 1, at(13)), at(13))).toMatchObject({ phase: { set: 1 }, secondsLeft: 45 });
        expect(timerView(withSetSkipped(timer, -1, at(60)), at(60))).toMatchObject({ phase: { set: 1 }, secondsLeft: 45 });
        expect(timerView(withSetSkipped(timer, -1, at(56)), at(56))).toMatchObject({ phase: { set: 0 }, secondsLeft: 45 });
        expect(timerView(withSetSkipped(timer, 1, at(180)), at(180)).phase).toBeNull();
    });
});
