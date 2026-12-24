import { rhythmDaysOf } from './rhythmDays';
import type { TrainingSplit, Workout } from './types';

const TODAY = '2026-12-24';
const split: TrainingSplit = {
    id: 's', name: 'PPL', createdAt: '', rhythm: true,
    days: [{ id: 'push', name: 'Push', exercises: [] }, { id: 'pull', name: 'Pull', exercises: [] }, { id: 'legs', name: 'Legs', exercises: [], restAfter: 1 }],
};
const workout = (dayId: string, date: string, isDone = true): Workout =>
    ({ id: date, date, startedAt: `${date}T10:00:00.000Z`, endedAt: isDone ? `${date}T11:00:00.000Z` : null, dayId, dayName: dayId, exercises: [] });
const typesFrom = (workouts: Workout[], dates: string[]): string => {
    const days = rhythmDaysOf(split, workouts, TODAY);
    return dates.map(date => (days?.typeOn(date) === 'training' ? 'T' : '-')).join('');
};
const AHEAD = ['2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31'];

describe('the days of a rhythm', () => {
    it('go on from the last workout', () => {
        expect(typesFrom([], AHEAD)).toBe('TTT-TTT-');
        expect(typesFrom([workout('push', '2026-12-23')], AHEAD)).toBe('TT-TTT-T');
        expect(typesFrom([workout('legs', '2026-12-23')], AHEAD)).toBe('-TTT-TTT');
    });

    it('keep today a training day during and after its workout', () => {
        expect(typesFrom([workout('push', TODAY)], AHEAD)).toBe('TTT-TTT-');
        expect(typesFrom([workout('push', TODAY, false)], AHEAD)).toBe('TTT-TTT-');
        expect(typesFrom([workout('legs', TODAY)], AHEAD)).toBe('T-TTT-TT');
    });

    it('move along when a training is put off, and past days are as trained', () => {
        const late = [workout('push', '2026-12-20')];
        expect(typesFrom(late, AHEAD)).toBe('TT-TTT-T');
        expect(typesFrom(late, ['2026-12-20', '2026-12-21', '2026-12-23'])).toBe('T--');
    });

    it('give the average share of trainings', () => {
        expect(rhythmDaysOf(split, [], TODAY)?.average).toEqual({ trainingShare: 0.75 });
    });

    it('are left to the weekdays without a rhythm or its trainings', () => {
        expect(rhythmDaysOf(null, [], TODAY)).toBeNull();
        expect(rhythmDaysOf({ ...split, rhythm: false }, [], TODAY)).toBeNull();
        expect(rhythmDaysOf({ ...split, days: [] }, [], TODAY)).toBeNull();
    });
});
