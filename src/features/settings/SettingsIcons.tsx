import React from 'react';
import type { ReactElement } from 'react';
import Svg, { Path } from 'react-native-svg';

/** Props of the settings icons. */
export interface SettingsIconProps {
    color: string;
}

/**
 * A left arrow, for the header's back button.
 * @param props - Component props, see {@link SettingsIconProps}
 * @returns The icon
 */
export const BackIcon = ({ color }: SettingsIconProps): ReactElement => (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <Path
            d="M19 12H5M5 12L12 19M5 12L12 5"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
);
