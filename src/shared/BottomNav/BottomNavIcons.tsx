/**
 * The tab icons of the bottom navigation, drawn as SVG paths in the
 * rounded line style of the design refresh (#243). Kept apart from BottomNav
 * so its file holds only the behaviour.
 */
import React from 'react';
import type { ReactElement } from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

/** Props every tab icon takes. */
export interface TabIconProps {
    color: string;
    /** Width and height in points; the current tab's icon is drawn a little larger. */
    size?: number;
    strokeWidth?: number;
}

const DEFAULT_SIZE = 24;
const DEFAULT_STROKE = 2;

/**
 * Training tab: a dumbbell.
 * @param props - Icon props, see {@link TabIconProps}
 * @returns The icon
 */
export const TrainingIcon = ({ color, size = DEFAULT_SIZE, strokeWidth = DEFAULT_STROKE }: TabIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <Rect x="5" y="5.5" width="4" height="13" rx="1.5" />
        <Rect x="15" y="5.5" width="4" height="13" rx="1.5" />
        <Path d="M9 12h6M2 9.5v5M22 9.5v5" />
    </Svg>
);

/**
 * Planner tab: a calendar.
 * @param props - Icon props, see {@link TabIconProps}
 * @returns The icon
 */
export const PlannerIcon = ({ color, size = DEFAULT_SIZE, strokeWidth = DEFAULT_STROKE }: TabIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <Rect x="3" y="5" width="18" height="16" rx="3" />
        <Path d="M8 3v4M16 3v4M3 10h18" />
    </Svg>
);

/**
 * Home tab: a house.
 * @param props - Icon props, see {@link TabIconProps}
 * @returns The icon
 */
export const HomeIcon = ({ color, size = DEFAULT_SIZE, strokeWidth = DEFAULT_STROKE }: TabIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
    </Svg>
);

/**
 * Dishes tab: a steaming bowl.
 * @param props - Icon props, see {@link TabIconProps}
 * @returns The icon
 */
export const DishesIcon = ({ color, size = DEFAULT_SIZE, strokeWidth = DEFAULT_STROKE }: TabIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M4 11h16v4a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" />
        <Path d="M2 11h20M9 7.5c0-1 1-1.5 1-2.5M14 7.5c0-1 1-1.5 1-2.5" />
    </Svg>
);

/**
 * Pantry tab: a jar with a lid and a label.
 * @param props - Icon props, see {@link TabIconProps}
 * @returns The icon
 */
export const PantryIcon = ({ color, size = DEFAULT_SIZE, strokeWidth = DEFAULT_STROKE }: TabIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <Rect x="7" y="3" width="10" height="3.5" rx="1" />
        <Path d="M7.5 6.5C5.8 7.4 5 8.8 5 10.5V18a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-7.5c0-1.7-.8-3.1-2.5-4" />
        <Path d="M5 11.5h14M5 16.5h14" />
    </Svg>
);
