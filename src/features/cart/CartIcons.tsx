/** The cart's SVG icons. */
import React from 'react';
import type { ReactElement } from 'react';
import Svg, { Path } from 'react-native-svg';

/** Props every cart icon takes. */
export interface CartIconProps {
    color: string;
}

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
