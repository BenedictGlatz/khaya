import React, { createElement } from 'react';
import type { ReactElement } from 'react';
import { View } from 'react-native';
import { tapFeedback } from '@core/haptics';
import HapticSwitch from '@shared/HapticSwitch';
import ToggleFace from './ToggleFace';
import type { ToggleProps } from './ToggleFace';

const NOTHING = (): void => undefined;

/**
 * Web: the drawn switch only shows the state. The finger, the keyboard and a screen reader get the
 * native switch laid over it, since that is what makes the iPhone tick (`HapticSwitch`).
 * @param props - Component props, see {@link ToggleProps}
 * @returns The switch
 */
export default function Toggle({ value, onValueChange, label, testID }: ToggleProps): ReactElement {
    const toggle = (): void => {
        tapFeedback();
        onValueChange(!value);
    };
    return (
        <View>
            {createElement('div', { inert: true, 'aria-hidden': true }, <ToggleFace value={value} onValueChange={NOTHING} />)}
            <HapticSwitch checked={value} onToggle={toggle} label={label} testID={testID} />
        </View>
    );
}
