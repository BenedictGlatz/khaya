// What the training tree lists: yesterday, today and the days after, one row for each training or rest day.
import type { ISODate } from '@core/storage/types';
import { doneUnits, plannedOn, unitsOn } from '@core/training';
import type { DayUnit, PlanVersion, TrainingDay, TrainingSplit, Workout } from '@core/training';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';

/** The fewest rows the tree has; a day with four trainings makes it one longer. */
export const LEAST_ROWS = 5;

/** One row of the tree. */
export interface TreeRow {
    /** Stays the same while the row moves up from tomorrow over today to yesterday. */
    key: string;
    date: ISODate;
    when: 'yesterday' | 'today' | 'ahead';
    /** The training; null on a rest day, and for one that is no longer in the plan. */
    day: TrainingDay | null;
    /** Its name, or that of the workout done instead; null on a rest day. */
    name: string | null;
    workout: Workout | null;
}

/** What {@link treeRows} works on. */
export interface TreeSource {
    split: TrainingSplit;
    /** What was planned when, see `planHistory.ts` in `@core/training`. */
    history: readonly PlanVersion[];
    workouts: readonly Workout[];
}

const daysFrom = (date: ISODate, days: number): ISODate => toLocalISODate(addDays(fromLocalISODate(date), days));

const rowsOf = (date: ISODate, when: TreeRow['when'], units: readonly DayUnit[], { split, workouts }: TreeSource): TreeRow[] => {
    if (units.length > 0) {
        return units.map(({ day, workout }) => ({
            key: `${date} ${day.id}`,
            date,
            when,
            day: split.days.find(({ id }) => id === day.id) ?? null,
            name: workout && workout.dayId !== day.id ? workout.dayName : day.name,
            workout,
        }));
    }
    // A training done on a rest day takes its row.
    const extra = [...workouts].reverse().find(workout => workout.date === date && workout.endedAt !== null) ?? null;
    return [{ key: `${date} rest`, date, when, day: null, name: extra?.dayName ?? null, workout: extra }];
};

/**
 * The rows of the tree on a day. Of yesterday only the last training is left; the calendar has the others.
 * @param source - The plan, its history and the workouts
 * @param today - The day
 * @returns Yesterday's row, today's one to four, and as many after them as fill the tree
 */
export const treeRows = (source: TreeSource, today: ISODate): TreeRow[] => {
    const { split, history, workouts } = source;
    const yesterday = daysFrom(today, -1);
    const before = doneUnits(plannedOn(history, yesterday) ?? [], workouts, yesterday);
    const rows = [
        ...rowsOf(yesterday, 'yesterday', before, source).slice(-1),
        ...rowsOf(today, 'today', doneUnits(unitsOn(split, today), workouts, today), source),
    ];
    const count = Math.max(LEAST_ROWS, rows.length + 1);
    for (let ahead = 1; rows.length < count; ahead++) {
        const date = daysFrom(today, ahead);
        rows.push(...rowsOf(date, 'ahead', unitsOn(split, date).map(day => ({ day, workout: null })), source));
    }
    return rows.slice(0, count);
};

/**
 * The row to do next, which the chameleon looks out beside.
 * @param rows - The rows, see {@link treeRows}
 * @returns The place of today's first open training or of today's rest day, −1 when everything is done
 */
export const nextRow = (rows: readonly TreeRow[]): number => rows.findIndex(row => row.when === 'today' && row.workout === null);

/**
 * The rows of the day before with those of today under them, for the change of day: the rows that go come first.
 * @param before - The rows as they were yesterday
 * @param rows - The rows of today
 * @returns The rows that go under the foliage, and what each of today's rows was labelled with before
 */
export const changedRows = (before: readonly TreeRow[], rows: readonly TreeRow[]): { gone: TreeRow[]; before: (TreeRow | undefined)[] } => {
    // Yesterday's last training stays on as the first row.
    const units = before.filter(row => row.when === 'today').length;
    return { gone: before.slice(0, units), before: rows.map((_, index) => before[units + index]) };
};
