/**
 * The phases as the planning sheet lists them (#611): the running one and the planned ones, each with its days, its goal,
 * the weight it starts and ends with and its daily calories. Free of React.
 */
import { datePlannedPhases, paceOfGoal, phaseTargetCalories } from '@core/calculations';
import type { ForecastPoint, GoalPhase, OwnPace, PhaseGoal, PlannedPhase, RunningPhaseGoal } from '@core/calculations';
import { daysBetween, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import type { PhaseRange } from '@core/utils/phaseDates';
import type { GoalBasis } from '@shared/useGoalProfile';

/** One phase of the plan. */
export interface PhasePlanRow {
    /** Its place among the planned ones, from 0; null for the running one. */
    index: number | null;
    phase: GoalPhase;
    start: Date;
    /** Its last day. */
    end: Date;
    goal: PhaseGoal | null;
    /** The days its goal has: all of a planned phase, those left of the running one. */
    days: number;
    /** The weight it starts at, for the running one today's, in kg; null when unknown. */
    startWeight: number | null;
    /** The weight to expect at its end; null when unknown. */
    endWeight: number | null;
    /** kcal a day on the average day; null while the profile is incomplete. */
    calories: number | null;
}

/** What {@link phasePlanRows} works from. */
export interface PhasePlanInput {
    phase: GoalPhase;
    range: PhaseRange;
    /** The goal of the running phase, or null. */
    running: RunningPhaseGoal | null;
    planned: readonly PlannedPhase[];
    /** The plan's line from today to the end of the last phase; empty when unknown. */
    line: readonly ForecastPoint[];
    basis: GoalBasis;
    today: Date;
}

/**
 * Lists the phases with what follows from the plan.
 * @param input - The running phase, the planned ones and what they are worked out from
 * @returns The running phase first
 */
export const phasePlanRows = ({ phase, range, running, planned, line, basis, today }: PhasePlanInput): PhasePlanRow[] => {
    const weightAt = (date: Date): number | null => line.find(point => point.phaseEnd && point.date === toLocalISODate(date))?.weight ?? null;
    const caloriesOf = (of: GoalPhase, pace: OwnPace | null): number | null => (basis.tdee > 0
        ? phaseTargetCalories({ tdee: basis.tdee, phase: of, phasePercents: basis.phasePercents, own: pace, manualOffset: basis.manualOffset })
        : null);

    const own = running && paceOfGoal(running.goal, running.from.weight, daysBetween(fromLocalISODate(running.from.date), range.end));
    const rows: PhasePlanRow[] = [{
        index: null, phase, start: range.start, end: range.end, goal: running?.goal ?? null,
        days: daysBetween(today, range.end),
        startWeight: basis.weight, endWeight: weightAt(range.end), calories: caloriesOf(phase, own),
    }];
    // The first planned phase starts where the running one ends, or today when that is over.
    let startWeight = weightAt(range.end) ?? line[0]?.weight ?? basis.weight;
    for (const [index, entry] of datePlannedPhases(planned, range.end, today).entries()) {
        const days = daysBetween(entry.start, entry.end) + 1;
        const pace = entry.goal && startWeight !== null ? paceOfGoal(entry.goal, startWeight, days) : null;
        const endWeight = weightAt(entry.end);
        rows.push({ index, phase: entry.phase, start: entry.start, end: entry.end, goal: entry.goal ?? null, days, startWeight, endWeight, calories: caloriesOf(entry.phase, pace) });
        startWeight = endWeight;
    }
    return rows;
};
