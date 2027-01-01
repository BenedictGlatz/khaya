import { withPlanVersion } from '@core/training';
import type { TrainingSplit } from '@core/training';
import { NO_STEPS } from '@core/utils/steps';
import { activityResult, trainingRegularity, trainingShare } from './movementScore';
import type { MovementDay } from './movementScore';
import { shareOut } from './scoreParts';
import { PLAN, REST_DAY, TRAINING_DAY, allWorkouts, daysBefore, planSince, workoutOn } from './scoreExamples.test-helper';

const movement = (change: Partial<MovementDay>): MovementDay => ({ planHistory: PLAN, workouts: [], steps: NO_STEPS, stepsGoal: 8000, ...change });

describe('trainingShare on a training day', () => {
    it('is the share of the trainings done', () => {
        const split: TrainingSplit = {
            id: 's', name: '', createdAt: '', days: ['a', 'b'].map(id => ({ id, name: id, exercises: [], weekdays: [3] })),
        };
        const twice = withPlanVersion([], split, '2026-12-01');
        expect(trainingShare(TRAINING_DAY, movement({ planHistory: twice }))).toBe(0);
        expect(trainingShare(TRAINING_DAY, movement({ planHistory: twice, workouts: [workoutOn(TRAINING_DAY)] }))).toBe(0.5);
    });

    it('gives nothing on top for more than planned', () => {
        const workouts = [workoutOn(TRAINING_DAY, 'a'), workoutOn(TRAINING_DAY, 'b'), workoutOn(TRAINING_DAY, 'c')];
        expect(trainingShare(TRAINING_DAY, movement({ workouts }))).toBe(1);
    });
});

describe('a training made up later (#577)', () => {
    const shareWith = (...workouts: string[]): number | null => trainingShare(TRAINING_DAY, movement({ workouts: workouts.map(day => workoutOn(day, day)) }));

    it('counts in full within two days', () => {
        expect(shareWith(REST_DAY)).toBe(1);
        // The plan's own training on the Friday makes up for nothing.
        expect(shareWith('2026-12-18')).toBe(0);
        expect(shareWith('2026-12-19')).toBe(0);
        const both = [workoutOn('2026-12-18', 'a'), workoutOn('2026-12-18', 'b')];
        expect(trainingShare(TRAINING_DAY, movement({ workouts: both }))).toBe(1);
    });

    it('makes up for one missed training only, the earlier one', () => {
        // Monday and Tuesday are training days, and only one workout came after them.
        const planHistory = planSince('2026-10-01', [1, 2]);
        const workouts = [workoutOn('2026-12-16')];
        expect(trainingShare('2026-12-14', movement({ planHistory, workouts }))).toBe(1);
        expect(trainingShare('2026-12-15', movement({ planHistory, workouts }))).toBe(0);
    });
});

describe('a day marked as ill (#577)', () => {
    it('is a rest day, and does not count as missed', () => {
        const illDays = new Set([TRAINING_DAY]);
        const workouts = allWorkouts(daysBefore(TRAINING_DAY, 1));
        expect(trainingShare(TRAINING_DAY, movement({ workouts }))).toBe(0);
        expect(trainingShare(TRAINING_DAY, movement({ workouts, illDays }))).toBe(1);
        expect(trainingRegularity(TRAINING_DAY, movement({ workouts }))?.missing).toBe(0);
        const all = allWorkouts(TRAINING_DAY);
        expect(trainingRegularity(TRAINING_DAY, movement({ workouts, illDays }))?.planned).toBe(all.length - 1);
        // Trained all the same: it counts.
        expect(trainingRegularity(TRAINING_DAY, movement({ workouts: all, illDays }))?.planned).toBe(all.length);
    });
});

describe('trainingShare on a rest day', () => {
    // Twelve trainings are planned in the four weeks up to the rest day.
    const regular = allWorkouts(REST_DAY);

    it('gives everything from four in five trainings on, and less below', () => {
        expect(regular).toHaveLength(12);
        expect(trainingShare(REST_DAY, movement({ workouts: regular }))).toBe(1);
        expect(trainingShare(REST_DAY, movement({ workouts: regular.slice(2) }))).toBe(1);
        expect(trainingShare(REST_DAY, movement({ workouts: regular.slice(6) }))).toBeCloseTo(0.625);
        expect(trainingShare(REST_DAY, movement({}))).toBe(0);
    });

    it('is worth the same with a workout on it: rest belongs to the plan', () => {
        const workouts = [...regular, workoutOn(REST_DAY)];
        expect(trainingShare(REST_DAY, movement({ workouts }))).toBe(1);
    });

    it('lets a training on another day make up for a missed one', () => {
        const moved = regular.slice(6).concat(regular.slice(0, 6).map(({ date }) => workoutOn(daysBefore(date, 1))));
        expect(trainingShare(REST_DAY, movement({ workouts: moved }))).toBe(1);
    });

    it('gives everything while hardly anything was planned yet', () => {
        expect(trainingShare(REST_DAY, movement({ planHistory: planSince(TRAINING_DAY, [1, 3, 5]) }))).toBe(1);
    });
});

describe('trainingShare without trainings', () => {
    it('counts no training without a plan, before it, and with one that never trains', () => {
        expect(trainingShare(REST_DAY, movement({ planHistory: [] }))).toBeNull();
        expect(trainingShare('2026-09-01', movement({}))).toBeNull();
        expect(trainingShare(REST_DAY, movement({ planHistory: planSince('2026-10-01', []) }))).toBeNull();
    });
});

describe('activityResult', () => {
    const pointsOf = (day: MovementDay): number[] => (shareOut([activityResult(TRAINING_DAY, day)], 350)[0]?.parts ?? []).map(({ points }) => points);
    const workouts = [workoutOn(TRAINING_DAY)];

    it('gives 20 for the training and up to 15 for the steps', () => {
        expect(pointsOf(movement({ workouts, steps: { steps: 4000, cyclingMinutes: 0 } }))).toEqual([20, 7.5]);
        expect(pointsOf(movement({ workouts, steps: { steps: 30000, cyclingMinutes: 0 } }))).toEqual([20, 15]);
    });

    it('gives all 35 for the steps without a plan, cycling included', () => {
        expect(pointsOf(movement({ planHistory: [], steps: { steps: 8000, cyclingMinutes: 0 } }))).toEqual([0, 35]);
        expect(pointsOf(movement({ planHistory: [], steps: { steps: 0, cyclingMinutes: 600 } }))).toEqual([0, 35]);
    });

    it('gives no more than 20 for the training without steps, and nothing without both', () => {
        expect(pointsOf(movement({ workouts }))).toEqual([20, 0]);
        expect(pointsOf(movement({ planHistory: [] }))).toEqual([0, 0]);
    });
});
