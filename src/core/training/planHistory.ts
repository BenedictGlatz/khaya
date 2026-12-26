// What was planned on a day that is over. The plan of today cannot tell: changing it would turn past days red or green
// after the fact. So every change of the schedule is kept with the day it began (setting `training_plan_history`).
import type { ISODate } from '@core/storage/types';
import { unitsOn } from './dayPlan';
import type { TrainingDay, TrainingSplit } from './types';

/** What of a training matters for when it is due. */
type ScheduledDay = Pick<TrainingDay, 'id' | 'name' | 'weekdays' | 'restAfter' | 'sameDay'>;

/** The schedule from one day on; null while no plan was in use. */
export interface PlanVersion {
    from: ISODate;
    plan: (Pick<TrainingSplit, 'id' | 'createdAt' | 'rhythm' | 'rhythmFrom' | 'unitOrder'> & { days: ScheduledDay[] }) | null;
}

const scheduleOf = (split: TrainingSplit | null): PlanVersion['plan'] => split && {
    id: split.id,
    createdAt: split.createdAt,
    rhythm: split.rhythm,
    rhythmFrom: split.rhythmFrom,
    unitOrder: split.unitOrder,
    days: split.days.map(({ id, name, weekdays, restAfter, sameDay }) => ({ id, name, weekdays, restAfter, sameDay })),
};

/**
 * The history with the plan as it is now. Several changes on one day leave one version; one without a change adds none.
 * @param history - The versions so far, the oldest first
 * @param split - The plan in use, or null without one
 * @param today - Today
 * @returns The new history, or the same one when nothing about the schedule changed
 */
export const withPlanVersion = (history: readonly PlanVersion[], split: TrainingSplit | null, today: ISODate): readonly PlanVersion[] => {
    const plan = scheduleOf(split);
    const last = history[history.length - 1];
    if (last && JSON.stringify(last.plan) === JSON.stringify(plan)) return history;
    return [...history.filter(version => version.from < today), { from: today, plan }];
};

/**
 * What was planned on a day.
 * @param history - The versions, the oldest first
 * @param date - The day
 * @returns Its trainings, none on a rest day; null for a day before the first version or without a plan
 */
export const plannedOn = (history: readonly PlanVersion[], date: ISODate): Pick<TrainingDay, 'id' | 'name'>[] | null => {
    const version = history.filter(({ from }) => from <= date).at(-1);
    if (!version?.plan || version.plan.days.length === 0) return null;
    const { plan } = version;
    return unitsOn({ ...plan, name: '', days: plan.days.map(day => ({ ...day, exercises: [] })) }, date);
};
