import React from 'react';
import type { ReactElement } from 'react';
import Svg, { Path } from 'react-native-svg';

/** Props of the settings icons. */
export interface SettingsIconProps {
    color: string;
    size?: number;
}

const DEFAULT_SIZE = 20;
const STROKE_WIDTH = 2;

/**
 * An arrow pointing right, for a row that opens a page of its own.
 * @param props - Component props, see {@link SettingsIconProps}
 * @returns The icon
 */
export const ChevronIcon = ({ color, size = DEFAULT_SIZE }: SettingsIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M9 6L15 12L9 18" stroke={color} strokeWidth={STROKE_WIDTH} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);
