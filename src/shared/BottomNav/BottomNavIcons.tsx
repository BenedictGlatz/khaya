/**
 * The five tab icons of the bottom navigation, drawn as SVG paths in the
 * rounded line style of the design refresh (#243). Kept apart from BottomNav
 * so its file holds only the behaviour.
 */
import React from 'react';
import type { ReactElement } from 'react';
import Svg, { Path, Circle, Rect } from 'react-native-svg';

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
 * Cart tab: a shopping cart.
 * @param props - Icon props, see {@link TabIconProps}
 * @returns The icon
 */
export const CartIcon = ({ color, size = DEFAULT_SIZE, strokeWidth = DEFAULT_STROKE }: TabIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M2 3h3l2.2 11.2a2 2 0 0 0 2 1.6h8.4a2 2 0 0 0 2-1.5L21 7H6" />
        <Circle cx="9.5" cy="20" r="1.4" />
        <Circle cx="17.5" cy="20" r="1.4" />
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
 * Ingredients tab: a leaf.
 * @param props - Icon props, see {@link TabIconProps}
 * @returns The icon
 */
export const IngredientsIcon = ({ color, size = DEFAULT_SIZE, strokeWidth = DEFAULT_STROKE }: TabIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10Z" />
        <Path d="M2 21c0-3 1.9-5.4 5.1-6" />
    </Svg>
);
