import { rhythmDaysOf } from './rhythmDays';
import type { TrainingSplit, Workout } from './types';

const split: TrainingSplit = {
    id: 's', name: 'PPL', createdAt: '', rhythm: true, rhythmFrom: { date: '2026-12-21', dayId: 'push' },
    days: [{ id: 'push', name: 'Push', exercises: [] }, { id: 'pull', name: 'Pull', exercises: [] }, { id: 'legs', name: 'Legs', exercises: [], restAfter: 1 }],
};
const workout = (date: string): Workout => ({ id: date, date, startedAt: '', endedAt: null, dayId: 'push', dayName: 'Push', exercises: [] });
const WEEK = ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28'];
const typesWith = (workouts: Workout[]): string => WEEK.map(date => (rhythmDaysOf(split, workouts)?.typeOn(date) === 'training' ? 'T' : '-')).join('');

describe('the days of a rhythm', () => {
    it('follow the rhythm, whether or not a training is logged', () => {
        expect(typesWith([])).toBe('-TTT-TTT-');
        expect(typesWith([workout('2026-12-21')])).toBe('-TTT-TTT-');
    });

    it('count a workout on a rest day', () => {
        expect(typesWith([workout('2026-12-24')])).toBe('-TTTTTTT-');
    });

    it('give the average share of trainings', () => {
        expect(rhythmDaysOf(split, [])?.average).toEqual({ trainingShare: 0.75 });
    });

    it('are left to the weekdays without a rhythm or its trainings', () => {
        expect(rhythmDaysOf(null, [])).toBeNull();
        expect(rhythmDaysOf({ ...split, rhythm: false }, [])).toBeNull();
        expect(rhythmDaysOf({ ...split, days: [] }, [])).toBeNull();
    });
});
