// What an exercise with a progression proposes for the next workout (#529, ADR 0077). It only fills the sets in: everything can be changed.
import type { ISODate } from '@core/storage/types';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { cycleWeekOf } from './percentCycle';
import { progressionOf, roundWeight } from './progression';
import type { LoggedExercise, LoggedSet, PercentProgression, PlannedExercise, ProposalReason, RepsProgression, Workout } from './types';

/** The working sets of an exercise as they are filled in, and why. */
export interface Proposal {
    sets: LoggedSet[];
    reason: ProposalReason;
}

const LIGHTER_DAYS = 7;
// A lighter week has a tenth less weight and one set fewer.
const LIGHTER_SHARE = 0.9;
/** After how many workouts without any improvement a lighter week is suggested. */
export const STALLED_WORKOUTS = 3;

const toDo = (count: number, setAt: (index: number) => Pick<LoggedSet, 'kg' | 'reps'>): LoggedSet[] =>
    Array.from({ length: count }, (_, index) => ({ ...setAt(index), at: null }));

const oneSetFewer = (sets: number): number => Math.max(1, sets - 1);

// The confirmed sets without the drop sets. Of a set done once per side the weaker side counts, and one with a side left out does not.
const workingSets = (exercise: LoggedExercise): LoggedSet[] => {
    const done = exercise.sets.filter(set => set.at !== null && !set.drop);
    const right = done.filter(set => set.side === 'right');
    if (!done.some(set => set.side)) return done;
    return done.filter(set => set.side === 'left').flatMap((left, index) => {
        const other = right[index];
        return other ? [{ ...left, reps: Math.min(left.reps, other.reps), kg: Math.min(left.kg ?? 0, other.kg ?? 0) || null }] : [];
    });
};

// How the planned exercise went, the latest last; a week made lighter on purpose says nothing. One not logged yet, such as in a copied plan, goes by any training of the exercise.
const pastSets = (entry: PlannedExercise, history: readonly Workout[]): { date: ISODate; sets: LoggedSet[] }[] => {
    const past = (isIt: (exercise: LoggedExercise) => boolean): { date: ISODate; sets: LoggedSet[] }[] => history.flatMap(({ date, exercises }) => {
        const logged = exercises.find(exercise => isIt(exercise) && exercise.measure === undefined && workingSets(exercise).length > 0);
        return !logged || logged.reason?.kind === 'lighter' || logged.reason?.kind === 'deload' ? [] : [{ date, sets: workingSets(logged) }];
    });
    const own = past(exercise => exercise.id === entry.id && exercise.exerciseId === entry.exerciseId);
    return own.length > 0 ? own : past(exercise => exercise.exerciseId === entry.exerciseId);
};

const heaviest = (sets: readonly LoggedSet[]): number => Math.max(...sets.map(set => set.kg ?? 0));

/**
 * Whether a lighter week the user took is still going on.
 * @param progression - The progression
 * @param date - The day
 * @returns True for seven days
 */
export const isLighterWeek = ({ lighterFrom }: RepsProgression, date: ISODate): boolean =>
    lighterFrom !== undefined && date >= lighterFrom && date < toLocalISODate(addDays(fromLocalISODate(lighterFrom), LIGHTER_DAYS));

const proposeReps = (entry: PlannedExercise, progression: RepsProgression, history: readonly Workout[], date: ISODate): Proposal => {
    const { min, max, step } = progression;
    const last = pastSets(entry, history).at(-1)?.sets;
    if (!last) return { sets: toDo(entry.sets, () => ({ kg: null, reps: min })), reason: { kind: 'first', min, max } };

    const weight = heaviest(last);
    // Zero is stored as bodyweight only.
    const kg = weight || null;
    if (isLighterWeek(progression, date)) {
        const lighter = Math.max(0, Math.min(weight - step, roundWeight(weight * LIGHTER_SHARE, step)));
        return { sets: toDo(oneSetFewer(entry.sets), () => ({ kg: lighter || null, reps: min })), reason: { kind: 'lighter' } };
    }
    const reached = last.filter(set => (set.kg ?? 0) === weight && set.reps >= max);
    if (reached.length === last.length && reached.length >= entry.sets) {
        // Whether there is a weight to add, only the user knows.
        if (kg === null) return { sets: toDo(entry.sets, () => ({ kg, reps: max })), reason: { kind: 'reached', reps: max } };
        return { sets: toDo(entry.sets, () => ({ kg: Math.round((weight + step) * 100) / 100, reps: min })), reason: { kind: 'raise', reps: max, step } };
    }
    const repsBefore = (index: number): number => (last[index] ?? last[last.length - 1])?.reps ?? min;
    return { sets: toDo(entry.sets, index => ({ kg, reps: Math.min(max, repsBefore(index) + 1) })), reason: { kind: 'reps', max } };
};

const proposePercent = (entry: PlannedExercise, cycle: PercentProgression, date: ISODate): Proposal | null => {
    const { max, weeks } = cycle;
    if (max <= 0) return null;
    const { week, isDeload, percent, kg } = cycleWeekOf(cycle, date);
    return {
        sets: toDo(isDeload ? oneSetFewer(entry.sets) : entry.sets, () => ({ kg, reps: entry.reps })),
        reason: isDeload ? { kind: 'deload', percent, max } : { kind: 'cycle', week, weeks, percent, max },
    };
};

/**
 * The working sets a planned exercise's progression proposes.
 * @param entry - The planned exercise
 * @param history - Every workout before, the oldest first
 * @param date - The day of the workout
 * @returns The sets still to do and why, or null when no progression decides
 */
export const proposeSets = (entry: PlannedExercise, history: readonly Workout[], date: ISODate): Proposal | null => {
    const progression = progressionOf(entry);
    if (!progression) return null;
    return progression.kind === 'reps' ? proposeReps(entry, progression, history, date) : proposePercent(entry, progression, date);
};

// More weight, or as much with more reps altogether.
const isBetter = (sets: readonly LoggedSet[], than: readonly LoggedSet[]): boolean => {
    const repsAt = (of: readonly LoggedSet[], kg: number): number => of.filter(set => (set.kg ?? 0) === kg).reduce((sum, set) => sum + set.reps, 0);
    const [kg, before] = [heaviest(sets), heaviest(than)];
    return kg === before ? repsAt(sets, kg) > repsAt(than, kg) : kg > before;
};

/**
 * Whether an exercise that goes by reps has not improved for {@link STALLED_WORKOUTS} workouts. After a lighter week,
 * or once the user closed the hint, it takes as many new ones.
 * @param entry - The planned exercise
 * @param history - Every workout, the oldest first
 * @param date - Today
 * @returns True when a lighter week is worth suggesting
 */
export const isStalled = (entry: PlannedExercise, history: readonly Workout[], date: ISODate): boolean => {
    const progression = progressionOf(entry);
    if (progression?.kind !== 'reps' || isLighterWeek(progression, date)) return false;
    // At the top of the range with bodyweight only there is nothing left to improve.
    if (proposeReps(entry, progression, history, date).reason.kind === 'reached') return false;
    const past = pastSets(entry, history.filter(workout => workout.endedAt !== null));
    const latest = past.slice(-STALLED_WORKOUTS);
    const [best, ...others] = past.slice(0, -STALLED_WORKOUTS);
    if (!best || latest.length < STALLED_WORKOUTS) return false;
    const since = [progression.lighterFrom ?? '', progression.hintClosed ?? ''].sort().at(-1) ?? '';
    if (latest.some(workout => workout.date <= since)) return false;
    const record = others.reduce((ahead, workout) => (isBetter(workout.sets, ahead.sets) ? workout : ahead), best);
    return !latest.some(workout => isBetter(workout.sets, record.sets));
};

/**
 * Whether the user is to be asked something about an exercise's progression.
 * @param entry - The planned exercise
 * @param history - Every workout, the oldest first
 * @param date - Today
 * @returns `max` for the calculation max of a new cycle, `lighter` for a lighter week, or null
 */
export const progressionQuestion = (entry: PlannedExercise, history: readonly Workout[], date: ISODate): 'max' | 'lighter' | null => {
    const progression = progressionOf(entry);
    if (progression?.kind === 'percent') return progression.max > 0 && cycleWeekOf(progression, date).isMaxDue ? 'max' : null;
    return isStalled(entry, history, date) ? 'lighter' : null;
};
