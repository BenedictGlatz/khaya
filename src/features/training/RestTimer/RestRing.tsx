import React from 'react';
import type { ReactElement } from 'react';
import Svg, { Circle } from 'react-native-svg';
import { useTheme } from '@theme/ThemeContext';
import { figureColors } from '../WeeklySetsTile/figureColors';

/** Props of {@link RestRing}. */
export interface RestRingProps {
    /** How much of the rest is left, 1 to 0. */
    left: number;
    radius: number;
    /** How wide its line is. */
    line: number;
    /** The square it is drawn in, wide enough for the line. */
    size: number;
}

/**
 * The ring of the rest, which empties with it.
 * @param props - Component props, see {@link RestRingProps}
 * @returns The ring, for the eye only
 */
const RestRing = ({ left, radius, line, size }: RestRingProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const middle = size / 2;
    const length = 2 * Math.PI * radius;
    const circle = { cx: middle, cy: middle, r: radius, fill: 'none', strokeWidth: line };
    return (
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            <Circle {...circle} stroke={colors.track} />
            {left > 0 ? (
                <Circle {...circle} stroke={figureColors(colors, isDarkMode).muscle.best} strokeLinecap="round" strokeDasharray={`${length * left} ${length}`} transform={`rotate(-90 ${middle} ${middle})`} />
            ) : null}
        </Svg>
    );
};

export default RestRing;
