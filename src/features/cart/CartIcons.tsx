/** The cart's SVG icons. */
import React from 'react';
import type { ReactElement } from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

/** Props every cart icon takes. */
export interface CartIconProps {
    color: string;
}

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

/**
 * A box with an arrow out of it, for sharing the list.
 * @param props - Icon props, see {@link CartIconProps}
 * @returns The icon
 */
export const ShareIcon = ({ color }: CartIconProps): ReactElement => (
    <Svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <Path d="M12 3V15M12 3L7.5 7.5M12 3L16.5 7.5" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M8 11H6C5.4 11 5 11.4 5 12V20C5 20.6 5.4 21 6 21H18C18.6 21 19 20.6 19 20V12C19 11.4 18.6 11 18 11H16" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);
