import React from 'react';
import type { ReactElement } from 'react';
import CheckCircle from '@shared/CheckCircle';
import type { EatenState } from '@features/diet/plannerTotals';

/** Props of {@link EatenCheckbox}. */
export interface EatenCheckboxProps {
    /** How many of the meals it stands for are ticked off; 'empty' draws nothing. */
    state: EatenState;
    /** What a screen reader announces, already translated. */
    label: string;
    onToggle: () => void;
    /** Handle for tests. */
    testID?: string;
}

/**
 * The check circle that ticks off several meals at once (a day, a week; #245):
 * empty while none is eaten, a minus while some are, a tick when all are.
 * The same circle as a single planned meal's, a size smaller.
 * @param props - Component props, see {@link EatenCheckboxProps}
 * @returns The circle, or nothing when there are no meals
 */
const EatenCheckbox = ({ state, label, onToggle, testID }: EatenCheckboxProps): ReactElement | null => {
    if (state === 'empty') return null;
    const checked = state === 'all' ? true : state === 'some' ? 'mixed' : false;
    return <CheckCircle checked={checked} onToggle={onToggle} label={label} size="small" testID={testID} />;
};

export default EatenCheckbox;
