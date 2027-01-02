import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { DEFAULT_PLANNED_WEEKS } from '@core/calculations';
import type { ForecastPoint, GoalPhase, PhaseGoal, PlannedPhase, RunningPhaseGoal } from '@core/calculations';
import { DAYS_PER_WEEK } from '@core/constants';
import { addDays } from '@core/utils/dates';
import type { PhaseRange } from '@core/utils/phaseDates';
import PhaseGoalSheet from '@features/dashboard/PhaseGoalSheet';
import PhasePlanSheet from '@features/dashboard/PhasePlanSheet';
import type { PhaseDraft } from '@features/dashboard/phaseGoalDraft';
import { phasePlanRows } from '@features/dashboard/phasePlanRows';
import type { GoalBasis } from '@shared/useGoalProfile';

/** What the sheets that plan the phases read and change, as `useGoalProfile` gives it. */
export interface PhasePlanning {
    phase: GoalPhase;
    range: PhaseRange;
    plannedPhases: readonly PlannedPhase[];
    /** The running phase's own goal, or null. */
    phaseGoal: RunningPhaseGoal | null;
    goalBasis: GoalBasis;
    onPlannedPhasesChange: (planned: PlannedPhase[]) => void;
    /** Gives the running phase a goal, or null for the general percentage, and its last day. */
    onPhaseGoalChange: (goal: PhaseGoal | null, end: Date) => void;
}

/** Props of {@link PhasePlanner}. */
export interface PhasePlannerProps extends PhasePlanning {
    isOpen: boolean;
    /** The plan's line from today to the end of the last phase. */
    line: readonly ForecastPoint[];
    onPickEnd: () => void;
    onClose: () => void;
}

/**
 * The two sheets behind *Plan* on Start (#611): the list of the phases, and the sheet of one of them, which takes the
 * list's place and gives it back.
 * @param props - Component props, see {@link PhasePlannerProps}
 * @returns Both sheets
 */
const PhasePlanner = ({
    isOpen, phase, range, plannedPhases, phaseGoal, goalBasis, line, onPlannedPhasesChange, onPhaseGoalChange, onPickEnd, onClose,
}: PhasePlannerProps): ReactElement => {
    // The phase keeps being shown while its sheet slides out.
    const [opened, setOpened] = useState<{ index: number | null; isOpen: boolean }>({ index: null, isOpen: false });
    const rows = phasePlanRows({ phase, range, running: phaseGoal, planned: plannedPhases, line, basis: goalBasis, today: new Date() });
    const row = rows.find(entry => entry.index === opened.index) ?? rows[0];
    const back = (): void => setOpened({ ...opened, isOpen: false });

    const save = ({ days, goal }: PhaseDraft): void => {
        back();
        if (opened.index === null) {
            onPhaseGoalChange(goal, addDays(new Date(), days));
            return;
        }
        onPlannedPhasesChange(plannedPhases.map((entry, index) => (
            index === opened.index ? { phase: entry.phase, weeks: days / DAYS_PER_WEEK, ...(goal ? { goal } : {}) } : entry
        )));
    };
    const move = (step: -1 | 1): void => {
        const moved = plannedPhases[opened.index ?? -1];
        if (!moved || opened.index === null) return;
        const others = plannedPhases.filter(entry => entry !== moved);
        others.splice(opened.index + step, 0, moved);
        onPlannedPhasesChange(others);
        setOpened({ ...opened, index: opened.index + step });
    };
    const remove = (): void => {
        back();
        onPlannedPhasesChange(plannedPhases.filter((_, index) => index !== opened.index));
    };

    return (
        <>
            <PhasePlanSheet
                visible={isOpen && !opened.isOpen}
                rows={rows}
                onOpen={index => setOpened({ index, isOpen: true })}
                onAppend={added => onPlannedPhasesChange([...plannedPhases, { phase: added, weeks: DEFAULT_PLANNED_WEEKS }])}
                onClose={onClose}
            />
            {row ? (
                <PhaseGoalSheet
                    visible={isOpen && opened.isOpen}
                    row={row}
                    setFrom={row.index === null ? phaseGoal?.from ?? null : null}
                    before={row.index === null ? null : plannedPhases[row.index - 1]?.phase ?? null}
                    hasNext={row.index !== null && row.index < plannedPhases.length - 1}
                    basis={goalBasis}
                    onSave={save}
                    onMove={move}
                    onRemove={remove}
                    onPickEnd={() => { back(); onPickEnd(); }}
                    onClose={back}
                />
            ) : null}
        </>
    );
};

export default PhasePlanner;
