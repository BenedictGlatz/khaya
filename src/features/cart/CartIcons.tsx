/** The cart's SVG icons. */
import React from 'react';
import type { ReactElement } from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

/** Props every cart icon takes. */
export interface CartIconProps {
    color: string;
}

/**
 * A tick, for checkboxes.
 * @param props - Icon props, see {@link CartIconProps}
 * @returns The icon
 */
export const CheckIcon = ({ color }: CartIconProps): ReactElement => (
    <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
        <Path d="M20 6L9 17L4 12" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

/**
 * A shopping bag, for the empty cart.
 * @param props - Icon props, see {@link CartIconProps}
 * @returns The icon
 */
export const CartBagIcon = ({ color }: CartIconProps): ReactElement => (
    <Svg width="48" height="48" viewBox="0 0 24 24" fill="none">
        <Path d="M6 2L3 6V20C3 21.1 3.9 22 5 22H19C20.1 22 21 21.1 21 20V6L18 2H6Z" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M3 6H21" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
        <Path d="M16 10C16 12.2 14.2 14 12 14C9.8 14 8 12.2 8 10" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

/**
 * A package, next to the number of packages to buy.
 * @param props - Icon props, see {@link CartIconProps}
 * @returns The icon
 */
export const PackageIcon = ({ color }: CartIconProps): ReactElement => (
    <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
        <Rect x="3" y="3" width="18" height="18" rx="3" stroke={color} strokeWidth="2" />
        <Path d="M3 9H21M9 3V21" stroke={color} strokeWidth="2" />
    </Svg>
);
