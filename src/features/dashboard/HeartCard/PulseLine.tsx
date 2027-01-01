import React from 'react';
import type { ReactElement } from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { GOOD_PULSE_MAX } from '@core/utils/heart';
import type { HeartSummary } from '@core/utils/heart';
import { useTheme } from '@theme/ThemeContext';

const SIDE = 7;
// How far the picture reaches around the edge of the good range, in beats, unless the pulse goes further.
const ABOVE = 10;
const BELOW = 12;
const RANGE_OPACITY = 0.16;

/** Props of {@link PulseLine}. */
export interface PulseLineProps {
    summary: HeartSummary;
    width: number;
    height: number;
    /** How thick the line is; the dot at its end follows. */
    strokeWidth: number;
}

/**
 * The pulse week by week as a line, over the good range as a soft area (#556). Weeks without a value are bridged.
 * @param props - Component props, see {@link PulseLineProps}
 * @returns The picture
 */
const PulseLine = ({ summary, width, height, strokeWidth }: PulseLineProps): ReactElement => {
    const { colors } = useTheme();
    const { weeks, kind, level } = summary;
    const limit = GOOD_PULSE_MAX[kind];
    const values = weeks.filter(value => value !== null);
    const top = Math.max(limit + ABOVE, ...values.map(value => value + 2));
    const bottom = Math.min(limit - BELOW, ...values.map(value => value - 2));
    const yOf = (pulse: number): number => ((top - pulse) / (top - bottom)) * height;
    const xOf = (index: number): number => SIDE + (index * (width - 2 * SIDE)) / (weeks.length - 1);
    const points = weeks.flatMap((value, index) => (value === null ? [] : [{ x: xOf(index), y: yOf(value) }]));
    const last = points.at(-1);
    const range = yOf(limit);
    return (
        <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} fill="none">
            <Rect x={0} y={range} width={width} height={height - range} rx={Math.min(8, height / 8)} fill={colors.primary} opacity={RANGE_OPACITY} />
            <Path
                d={points.map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')}
                stroke={colors.primary} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
            />
            {last ? <Circle cx={last.x} cy={last.y} r={strokeWidth * 1.8} fill={level === 'high' ? colors.warning : colors.primary} stroke={colors.surface} strokeWidth={2} /> : null}
        </Svg>
    );
};

export default PulseLine;
