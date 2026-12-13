/**
 * The five tab icons of the bottom navigation, drawn as SVG paths. Kept apart
 * from BottomNav so its file holds only the behaviour.
 */
import React from 'react';
import type { ReactElement } from 'react';
import Svg, { Path, Circle, Line, Rect } from 'react-native-svg';

/** Props every tab icon takes. */
export interface TabIconProps {
    /** Whether the tab is the current one; icons may draw themselves filled. */
    active: boolean;
    color: string;
}

/**
 * Planner tab: a calendar grid.
 * @param props - Icon props, see {@link TabIconProps}
 * @returns The icon
 */
export const PlannerIcon = ({ color }: TabIconProps): ReactElement => (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <Rect x="3" y="3" width="18" height="18" rx="2" stroke={color} strokeWidth="2" fill="none" />
        <Line x1="3" y1="9" x2="21" y2="9" stroke={color} strokeWidth="2" />
        <Line x1="3" y1="15" x2="21" y2="15" stroke={color} strokeWidth="2" />
        <Line x1="9" y1="3" x2="9" y2="21" stroke={color} strokeWidth="2" />
        <Line x1="15" y1="3" x2="15" y2="21" stroke={color} strokeWidth="2" />
    </Svg>
);

/**
 * Cart tab: a shopping cart whose wheels fill in when active.
 * @param props - Icon props, see {@link TabIconProps}
 * @returns The icon
 */
export const CartIcon = ({ active, color }: TabIconProps): ReactElement => (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <Path
            d="M1 1H5L5.4 3M5.4 3H23L19 13H7M5.4 3L7 13M7 13L5 17H19"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
        <Circle cx="8" cy="21" r="2" stroke={color} strokeWidth="2" fill={active ? color : 'none'} />
        <Circle cx="18" cy="21" r="2" stroke={color} strokeWidth="2" fill={active ? color : 'none'} />
    </Svg>
);

/**
 * Home tab: a house.
 * @param props - Icon props, see {@link TabIconProps}
 * @returns The icon
 */
export const HomeIcon = ({ color }: TabIconProps): ReactElement => (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <Path
            d="M3 9L12 2L21 9V20C21 20.5304 20.7893 21.0391 20.4142 21.4142C20.0391 21.7893 19.5304 22 19 22H5C4.46957 22 3.96086 21.7893 3.58579 21.4142C3.21071 21.0391 3 20.5304 3 20V9Z"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
        />
        <Path
            d="M9 22V12H15V22"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
);

/**
 * Dishes tab: a plate with crossed cutlery.
 * @param props - Icon props, see {@link TabIconProps}
 * @returns The icon
 */
export const DishesIcon = ({ color }: TabIconProps): ReactElement => (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth="2" fill="none" />
        <Path d="M9 9L15 15" stroke={color} strokeWidth="2" strokeLinecap="round" />
        <Path d="M15 9L9 15" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </Svg>
);

/**
 * Ingredients tab: a banana.
 * @param props - Icon props, see {@link TabIconProps}
 * @returns The icon
 */
export const IngredientsIcon = ({ color }: TabIconProps): ReactElement => (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <Path
            d="M4 14C4 14 5 7 10 5C15 3 20 4 21 6C22 8 20 10 18 11C16 12 10 14 8 18C6 22 4 14 4 14Z"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
        />
        <Path
            d="M10 5C10 5 11 3 13 3"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
        />
    </Svg>
);
