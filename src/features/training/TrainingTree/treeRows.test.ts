import type { TrainingDay, TrainingSplit, Workout } from '@core/training';
import { withPlanVersion } from '@core/training';
import { changedRows, nextRow, treeRows } from './treeRows';
import type { TreeRow, TreeSource } from './treeRows';

const [MONDAY, TUESDAY, WEDNESDAY] = ['2026-12-21', '2026-12-22', '2026-12-23'] as const;
const day = (id: string, weekdays: number[]): TrainingDay => ({ id, name: id, exercises: [], weekdays });
const split: TrainingSplit = {
    id: 's', name: '', createdAt: '', days: [day('upper', [1]), day('box', [2]), day('stretch', [2]), day('legs', [3]), day('arms', [5])],
};
const workout = (date: string, dayId: string): Workout => ({ id: date + dayId, date, startedAt: '', endedAt: 'then', dayId, dayName: dayId, exercises: [] });
const source = (workouts: Workout[] = [], plan = split): TreeSource => ({ split: plan, history: withPlanVersion([], plan, '2026-12-01'), workouts });
const names = (rows: readonly TreeRow[]): (string | null)[] => rows.map(({ name }) => name);

describe('treeRows', () => {
    it('lists yesterday, every training of today, and the days after', () => {
        const rows = treeRows(source([workout(MONDAY, 'upper'), workout(TUESDAY, 'box')]), TUESDAY);
        expect(names(rows)).toEqual(['upper', 'box', 'stretch', 'legs', null]);
        expect(rows.map(({ when }) => when)).toEqual(['yesterday', 'today', 'today', 'ahead', 'ahead']);
        expect(rows.map(row => row.workout !== null)).toEqual([true, true, false, false, false]);
        expect(nextRow(rows)).toBe(2);
    });

    it('keeps only the last training of yesterday, open when it was missed', () => {
        const rows = treeRows(source([workout(TUESDAY, 'box')]), WEDNESDAY);
        expect(rows[0]).toMatchObject({ name: 'stretch', when: 'yesterday', workout: null });
        expect(rows[0]?.day?.id).toBe('stretch');
    });

    it('is one longer with four trainings today', () => {
        const full = { ...split, days: [...split.days, day('run', [2]), day('abs', [2])] };
        expect(treeRows(source([], full), TUESDAY)).toHaveLength(6);
    });

    it('shows a training done on a rest day, and where the day was swapped its name', () => {
        const rest = treeRows(source([workout('2026-12-24', 'legs')]), '2026-12-24');
        expect(rest[1]).toMatchObject({ name: 'legs', workout: { dayId: 'legs' } });
        expect(nextRow(rest)).toBe(-1);
        expect(names(treeRows(source([workout(WEDNESDAY, 'arms')]), WEDNESDAY))[1]).toBe('arms');
    });

    it('goes over to the new day row by row', () => {
        const src = source([workout(MONDAY, 'upper'), workout(TUESDAY, 'box'), workout(TUESDAY, 'stretch')]);
        const rows = treeRows(src, WEDNESDAY);
        const { gone, before } = changedRows(treeRows(src, TUESDAY), rows);
        expect(names(gone)).toEqual(['upper', 'box']);
        expect(before[0]?.key).toBe(rows[0]?.key);
        expect(before[1]?.key).toBe(rows[1]?.key);
        expect(before[4]).toBeUndefined();
    });
});
