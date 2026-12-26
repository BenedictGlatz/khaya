import { plannedOn, withPlanVersion } from './planHistory';
import type { PlanVersion } from './planHistory';
import { calendarDay, countUnits, monthDates, weekDates } from './trainingCalendar';
import type { TrainingSplit, Workout } from './types';

const TODAY = '2026-12-26';
const plan = (weekdays: number[][]): TrainingSplit =>
    ({ id: 's', name: 'Mine', createdAt: '', days: weekdays.map((on, index) => ({ id: `d${index}`, name: `D${index}`, exercises: [], weekdays: on })) });
const workout = (id: string, date: string, dayId: string): Workout => ({ id, date, startedAt: '', endedAt: 'then', dayId, dayName: dayId, exercises: [] });
// Wednesday and Saturday, two trainings on Wednesday.
const history: readonly PlanVersion[] = withPlanVersion([], plan([[3, 6], [3]]), '2026-12-14');
const statusOn = (date: string, workouts: Workout[] = []): string => calendarDay(date, TODAY, history, workouts).status;

describe('planHistory', () => {
    it('keeps what was planned on past days when the plan changes', () => {
        const changed = withPlanVersion(history, plan([[1]]), '2026-12-22');
        expect(plannedOn(changed, '2026-12-16')?.map(({ id }) => id)).toEqual(['d0', 'd1']);
        expect(plannedOn(changed, '2026-12-23')).toEqual([]);
        expect(plannedOn(changed, '2026-12-01')).toBeNull();
    });

    it('adds a version only when the schedule changed, and one a day', () => {
        expect(withPlanVersion(history, plan([[3, 6], [3]]), TODAY)).toBe(history);
        const twice = withPlanVersion(withPlanVersion(history, plan([[1]]), TODAY), plan([[2]]), TODAY);
        expect(twice.map(({ from }) => from)).toEqual(['2026-12-14', TODAY]);
        expect(plannedOn(withPlanVersion(history, null, TODAY), TODAY)).toBeNull();
    });
});

describe('calendarDay', () => {
    it('tells full, part, missed and rest', () => {
        const one = [workout('w1', '2026-12-23', 'd1')];
        expect(statusOn('2026-12-23', [...one, workout('w2', '2026-12-23', 'd0')])).toBe('full');
        expect(statusOn('2026-12-23', one)).toBe('part');
        expect(statusOn('2026-12-23')).toBe('missed');
        expect(statusOn('2026-12-24')).toBe('rest');
    });

    it('says nothing about today before the first training, days ahead and before the plan', () => {
        expect(statusOn(TODAY)).toBe('none');
        expect(statusOn('2026-12-30')).toBe('none');
        expect(statusOn('2026-12-09')).toBe('none');
        expect(statusOn('2026-12-09', [workout('w', '2026-12-09', 'x')])).toBe('full');
    });

    it('lists a workout beyond the plan apart', () => {
        const extra = calendarDay('2026-12-24', TODAY, history, [workout('w', '2026-12-24', 'x')]);
        expect(extra).toMatchObject({ status: 'full', units: [], extra: [{ id: 'w' }], number: 24, isToday: false });
    });
});

it('lays out months and weeks from the weekday they start on', () => {
    expect(monthDates('2026-12-26', 6)).toMatchObject({ blanks: 3, dates: { length: 31, 0: '2026-12-01', 30: '2026-12-31' } });
    expect(monthDates('2026-12-26', 1).blanks).toBe(1);
    expect(weekDates('2026-12-25', 6)).toEqual(['2026-12-19', '2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25']);
    expect(weekDates('2026-12-26', 6)[0]).toBe('2026-12-26');
});

it('counts trainings up to today', () => {
    const days = monthDates(TODAY, 6).dates.map(date => calendarDay(date, TODAY, history, [workout('w', '2026-12-16', 'd0')]));
    // Two Wednesdays with two trainings, two Saturdays with one.
    expect(countUnits(days, TODAY)).toEqual({ done: 1, planned: 6 });
});
