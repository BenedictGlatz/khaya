import React from 'react';
import type { ReactElement } from 'react';
import { Switch } from 'react-native';
import { useTheme } from '@theme/ThemeContext';

/** Props of `Toggle`. */
export interface ToggleProps {
    value: boolean;
    onValueChange: (value: boolean) => void;
    /** What it switches, for a screen reader. */
    label: string;
    testID?: string;
}

/** Props of {@link ToggleFace}. */
export type ToggleFaceProps = Omit<ToggleProps, 'label'> & Partial<Pick<ToggleProps, 'label'>>;

/**
 * The platform's switch in the app's colours, without the tick `Toggle` adds.
 * @param props - Component props, see {@link ToggleFaceProps}
 * @returns The switch
 */
const ToggleFace = ({ value, onValueChange, label, testID }: ToggleFaceProps): ReactElement => {
    const { colors } = useTheme();
    return (
        <Switch
            value={value}
            onValueChange={onValueChange}
            trackColor={{ false: colors.switchTrack, true: colors.primary }}
            thumbColor={colors.switchThumb}
            // Web only: the thumb of a switched-on switch, teal by default there.
            {...{ activeThumbColor: colors.switchThumb }}
            accessibilityLabel={label}
            testID={testID}
        />
    );
};

export default ToggleFace;
