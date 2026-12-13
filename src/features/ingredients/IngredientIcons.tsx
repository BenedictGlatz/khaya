/** The ingredients feature's SVG icons. */
import React from 'react';
import type { ReactElement } from 'react';
import Svg, { Path } from 'react-native-svg';

/** Props every ingredient icon takes. */
export interface IngredientIconProps {
    color: string;
    /** Width and height in points. */
    size?: number;
}

/**
 * A cross, for closing the form.
 * @param props - Icon props, see {@link IngredientIconProps}
 * @returns The icon
 */
export const CloseIcon = ({ color, size = 24 }: IngredientIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M18 6L6 18M6 6L18 18" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </Svg>
);

/**
 * A plus, for adding.
 * @param props - Icon props, see {@link IngredientIconProps}
 * @returns The icon
 */
export const PlusIcon = ({ color, size = 16 }: IngredientIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M12 5V19M5 12H19" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
    </Svg>
);

/**
 * A bin, for deleting a store section.
 * @param props - Icon props, see {@link IngredientIconProps}
 * @returns The icon
 */
export const TrashIcon = ({ color, size = 16 }: IngredientIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
            d="M3 6H5H21M19 6V20C19 21.1 18.1 22 17 22H7C5.9 22 5 21.1 5 20V6M8 6V4C8 2.9 8.9 2 10 2H14C15.1 2 16 2.9 16 4V6"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
);
