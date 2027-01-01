import React from 'react';
import type { ReactElement } from 'react';
import Svg, { Path } from 'react-native-svg';

/** Props of {@link BubbleTail}. */
export interface BubbleTailProps {
    /** The bubble's surface and rim. */
    surface: string;
    rim: string;
}

/** The rim's width, the same all around bubble and tail. */
export const BUBBLE_RIM = 7;
/** The tail's size. Its top lies on the inner edge of the bubble's rim. */
export const TAIL_WIDTH = 72;
export const TAIL_HEIGHT = 32;

// The rim flows out of the bubble's lower edge, around a soft tip, and back into it.
const OUTSIDE = 'M0 7C13 7 19 10 24 15.5L31.5 24C34 26.8 38 26.8 40.5 24L48 15.5C53 10 59 7 72 7V0H0Z';
// The surface does the same 7 points further in, and opens the rim towards the bubble.
const INSIDE = 'M0 -1V0C15 0 23 4.5 29.2 10.9L34.6 17C35.4 17.9 36.6 17.9 37.4 17L42.8 10.9C49 4.5 57 0 72 0V-1Z';

/**
 * The corner of the speech bubble that points to the chameleon, in one piece with the bubble's rim.
 * @param props - Component props, see {@link BubbleTailProps}
 * @returns The tail
 */
const BubbleTail = ({ surface, rim }: BubbleTailProps): ReactElement => (
    <Svg width={TAIL_WIDTH} height={TAIL_HEIGHT} viewBox={`0 -1 ${TAIL_WIDTH} ${TAIL_HEIGHT}`}>
        <Path d={OUTSIDE} fill={rim} />
        <Path d={INSIDE} fill={surface} />
    </Svg>
);

export default BubbleTail;
