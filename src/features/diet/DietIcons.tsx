import React from 'react';
import type { ReactElement } from 'react';
import Svg, { Path, Circle, Rect } from 'react-native-svg';

/** Props of the planner icons. */
export interface DietIconProps {
    color: string;
    /** Width and height in points; each icon has its own default. */
    size?: number;
}

/**
 * A plate seen from above, standing in for a dish's picture.
 * @param props - Component props, see {@link DietIconProps}
 * @returns The icon
 */
export const FoodIcon = ({ color, size = 32 }: DietIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Circle cx="12" cy="12" r="8" fill={color} opacity={0.3} />
        <Circle cx="12" cy="12" r="5" fill={color} />
    </Svg>
);

/**
 * Three dots stacked, for the presets menu.
 * @param props - Component props, see {@link DietIconProps}
 * @returns The icon
 */
export const MoreIcon = ({ color, size = 16 }: DietIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Circle cx="12" cy="5" r="2.5" fill={color} />
        <Circle cx="12" cy="12" r="2.5" fill={color} />
        <Circle cx="12" cy="19" r="2.5" fill={color} />
    </Svg>
);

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
 * A chevron pointing right, to the next week or month.
 * @param props - Component props, see {@link DietIconProps}
 * @returns The icon
 */
export const ChevronRightIcon = ({ color, size = 24 }: DietIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M9 18L15 12L9 6" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

/**
 * A calendar page with a dot, for opening the month calendar.
 * @param props - Component props, see {@link DietIconProps}
 * @returns The icon
 */
export const CalendarIcon = ({ color, size = 22 }: DietIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Rect x="3" y="4" width="18" height="18" rx="2" stroke={color} strokeWidth="2" />
        <Path d="M16 2V6M8 2V6M3 10H21" stroke={color} strokeWidth="2" strokeLinecap="round" />
        <Circle cx="12" cy="16" r="1.5" fill={color} />
    </Svg>
);

/**
 * A target, heading the daily goal card.
 * @param props - Component props, see {@link DietIconProps}
 * @returns The icon
 */
export const TargetIcon = ({ color, size = 16 }: DietIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth="2" />
        <Circle cx="12" cy="12" r="6" stroke={color} strokeWidth="2" />
        <Circle cx="12" cy="12" r="2" fill={color} />
    </Svg>
);

/**
 * A calendar page with lines, heading the weekly average card.
 * @param props - Component props, see {@link DietIconProps}
 * @returns The icon
 */
export const WeekIcon = ({ color, size = 16 }: DietIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Rect x="3" y="4" width="18" height="18" rx="2" stroke={color} strokeWidth="2" />
        <Path d="M16 2V6M8 2V6M3 10H21" stroke={color} strokeWidth="2" strokeLinecap="round" />
        <Path d="M7 14H17M7 18H13" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </Svg>
);

/**
 * A floppy disk, for saving a preset.
 * @param props - Component props, see {@link DietIconProps}
 * @returns The icon
 */
export const SaveIcon = ({ color, size = 22 }: DietIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M19 21H5C3.9 21 3 20.1 3 19V5C3 3.9 3.9 3 5 3H16L21 8V19C21 20.1 20.1 21 19 21Z" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M17 21V13H7V21M7 3V8H15" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

/**
 * An arrow into a tray, for loading a preset.
 * @param props - Component props, see {@link DietIconProps}
 * @returns The icon
 */
export const LoadIcon = ({ color, size = 22 }: DietIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M21 15V19C21 20.1 20.1 21 19 21H5C3.9 21 3 20.1 3 19V15" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M7 10L12 15L17 10" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M12 15V3" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

/**
 * A plus in a circle, for creating a preset.
 * @param props - Component props, see {@link DietIconProps}
 * @returns The icon
 */
export const PlusCircleIcon = ({ color, size = 22 }: DietIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth="2" />
        <Path d="M12 8V16M8 12H16" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </Svg>
);

