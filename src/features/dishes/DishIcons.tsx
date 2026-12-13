/** The dishes feature's SVG icons. */
import React from 'react';
import type { ReactElement } from 'react';
import Svg, { Path } from 'react-native-svg';

/** Props every dish icon takes. */
export interface DishIconProps {
    color: string;
    /** Width and height in points. */
    size?: number;
    /** Line width in viewBox units. */
    strokeWidth?: number;
}

/**
 * A cross, for closing a sheet.
 * @param props - Icon props, see {@link DishIconProps}
 * @returns The icon
 */
export const CloseIcon = ({ color, size = 24 }: DishIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M18 6L6 18M6 6L18 18" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </Svg>
);

/**
 * A plus, for adding.
 * @param props - Icon props, see {@link DishIconProps}
 * @returns The icon
 */
export const PlusIcon = ({ color, size = 20, strokeWidth = 2 }: DishIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M12 5V19M5 12H19" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    </Svg>
);

/**
 * A bin, for removing an ingredient line.
 * @param props - Icon props, see {@link DishIconProps}
 * @returns The icon
 */
export const TrashIcon = ({ color, size = 18 }: DishIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
            d="M3 6H21M8 6V4C8 3 9 2 10 2H14C15 2 16 3 16 4V6M19 6V20C19 21 18 22 17 22H7C6 22 5 21 5 20V6"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
);
