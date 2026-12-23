import React from 'react';
import type { ReactElement } from 'react';
import { tapFeedback } from '@core/haptics';
import ToggleFace from './ToggleFace';
import type { ToggleProps } from './ToggleFace';

/**
 * An on/off switch whose change can be felt. The web version is Toggle.web.tsx.
 * @param props - Component props, see {@link ToggleProps}
 * @returns The switch
 */
export default function Toggle({ onValueChange, ...face }: ToggleProps): ReactElement {
    const change = (value: boolean): void => {
        tapFeedback();
        onValueChange(value);
    };
    return <ToggleFace {...face} onValueChange={change} />;
}
