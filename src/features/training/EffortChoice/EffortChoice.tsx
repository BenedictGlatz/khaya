import React from 'react';
import type { ReactElement } from 'react';
import { EFFORTS } from '@core/training';
import type { Effort } from '@core/training';
import SegmentedControl from '@shared/SegmentedControl';
import { useTrainingWords } from '../useTrainingWords';

/** Props of {@link EffortChoice}. */
export interface EffortChoiceProps {
    effort: Effort;
    onChange: (effort: Effort) => void;
    /** Raised instead of filled, where it must not draw the eye, and higher to hit it in between two rounds. */
    isQuiet?: boolean;
    /** Each option's handle is this followed by `-` and its name. */
    testID: string;
}

/**
 * How strenuous something by time is, or was: easy, medium or hard.
 * @param props - Component props, see {@link EffortChoiceProps}
 * @returns The choice
 */
const EffortChoice = ({ effort, onChange, isQuiet = false, testID }: EffortChoiceProps): ReactElement => {
    const words = useTrainingWords();
    return (
        <SegmentedControl
            stretch
            isLarge={isQuiet}
            tone={isQuiet ? 'quiet' : 'accent'}
            options={EFFORTS.map(value => ({ value, label: words.effort(value), testID: `${testID}-${value}` }))}
            selected={effort}
            onSelect={onChange}
        />
    );
};

export default EffortChoice;
