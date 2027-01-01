import React from 'react';
import type { ReactElement } from 'react';
import Svg, { Path } from 'react-native-svg';

/** Props of the planner icons. */
export interface DietIconProps {
    color: string;
    /** Width and height in points; each icon has its own default. */
    size?: number;
}

/**
 * A chevron pointing left, to the previous week or month.
 * @param props - Component props, see {@link DietIconProps}
 * @returns The icon
 */
export const ChevronLeftIcon = ({ color, size = 24 }: DietIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M15 18L9 12L15 6" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

/**
 * Two stacked layers, for the week presets.
 * @param props - Component props, see {@link DietIconProps}
 * @returns The icon
 */
export const LayersIcon = ({ color, size = 22 }: DietIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M12 3L21 8L12 13L3 8Z" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M3 13L12 18L21 13" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

/**
 * A steaming pot, for a meal prep.
 * @param props - Component props, see {@link DietIconProps}
 * @returns The icon
 */
export const PotIcon = ({ color, size = 20 }: DietIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M4 11H20V15A5 5 0 0 1 15 20H9A5 5 0 0 1 4 15Z" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M2 11H22M9 7.5C9 6.5 10 6 10 5M14 7.5C14 6.5 15 6 15 5" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

/**
 * An arrow down onto a line, for saving the week as a preset.
 * @param props - Component props, see {@link DietIconProps}
 * @returns The icon
 */
export const SaveIcon = ({ color, size = 22 }: DietIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M12 4V15M7 10L12 15L17 10M5 20H19" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

/**
 * An arrow up from under a line, for loading a preset into the week.
 * @param props - Component props, see {@link DietIconProps}
 * @returns The icon
 */
export const LoadIcon = ({ color, size = 22 }: DietIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M5 4H19M12 20V9M7 14L12 9L17 14" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);


/**
 * An apple, for a snack.
 * @param props - Component props, see {@link DietIconProps}
 * @returns The icon
 */
export const AppleIcon = ({ color, size = 22 }: DietIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
            d="M12 7.6C10.6 6.6 9 6.3 7.7 6.8 5.3 7.7 4.2 10.4 4.8 13.6 5.5 17.3 7.8 20.6 10.1 20.6 10.9 20.6 11.3 20.2 12 20.2S13.1 20.6 13.9 20.6C16.2 20.6 18.5 17.3 19.2 13.6 19.8 10.4 18.7 7.7 16.3 6.8 15 6.3 13.4 6.6 12 7.6ZM12 7.6C12 5.4 13.1 3.6 15 3"
            stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
        />
    </Svg>
);
