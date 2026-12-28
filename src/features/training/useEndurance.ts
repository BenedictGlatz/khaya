import { useMemo } from 'react';
import { enduranceLoads, enduranceWeek, planFocus } from '@core/training';
import type { BodyPart, EnduranceWeek, Exercise, PartLoad, PlanFocus, TrainingSplit } from '@core/training';

/** The endurance in a plan, as the pages with the muscles show it (ADR 0073). */
export interface PlanEndurance {
    /** What the figure shows: sets, or endurance when the plan has nothing else. */
    focus: PlanFocus;
    /** Null for a plan without endurance, which then looks as ever. */
    week: EnduranceWeek | null;
    /** The parts it demands, the most demanded first. */
    loads: readonly PartLoad[];
    loadOf: ReadonlyMap<BodyPart, PartLoad>;
}

/**
 * The endurance in a plan.
 * @param split - The plan, or null without one
 * @param exerciseById - Every exercise by its id
 * @returns See {@link PlanEndurance}
 */
export const useEndurance = (split: TrainingSplit | null, exerciseById: ReadonlyMap<string, Exercise>): PlanEndurance => useMemo(() => {
    const loads = split ? enduranceLoads(split, exerciseById) : [];
    return {
        focus: split ? planFocus(split, exerciseById) : 'strength',
        week: split ? enduranceWeek(split, exerciseById) : null,
        loads,
        loadOf: new Map(loads.map(load => [load.part, load])),
    };
}, [split, exerciseById]);
