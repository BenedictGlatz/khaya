import React from 'react';
import type { ReactElement } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import type { IconProps } from '@shared/icons';

const VIEW = '0 0 24 24';

// Icons only the training pages draw, in the line style of `@shared/icons`.
const line = (name: string, paths: string, size: number, strokeWidth: number, dot?: { x: number; y: number; r: number }): ((props: IconProps) => ReactElement) => {
    const Icon = ({ color, size: ownSize = size, strokeWidth: ownWidth = strokeWidth }: IconProps): ReactElement => (
        <Svg width={ownSize} height={ownSize} viewBox={VIEW}>
            {dot ? <Circle cx={dot.x} cy={dot.y} r={dot.r} fill="none" stroke={color} strokeWidth={ownWidth} /> : null}
            <Path d={paths} fill="none" stroke={color} strokeWidth={ownWidth} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
    Icon.displayName = name;
    return Icon;
};

/** Cardio: a running shoe. */
export const ShoeIcon = line('ShoeIcon', 'M3 16.5h15.5a2.5 2.5 0 0 0 2.5-2.5c0-1.6-1.2-2.3-2.8-2.7L14 10l-2.5-4.5L8 8l-1-2-4 2zM3 20h18', 44, 1.8);

/** Boxing: a glove. */
export const GloveIcon = line('GloveIcon', 'M6 12V8.5a2 2 0 0 1 4 0V8a2 2 0 0 1 4 0 2 2 0 0 1 4 .5V14a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-3l-1.6-2.8A1.7 1.7 0 0 1 6 12Zm4 0h4', 44, 1.8);

/** Stretching: someone bending over their legs. */
export const StretchIcon = line('StretchIcon', 'M3.5 19.5H21M4.5 19C4 13 7.5 9.5 12.5 11M9.5 14.5l8.5 1.5', 44, 1.8, { x: 16.5, y: 8, r: 2.3 });

/** Stop a running timer for a moment. */
export const PauseIcon = line('PauseIcon', 'M8.5 5v14M15.5 5v14', 38, 2.8);

/** Back to the start of a set, and on to the next one. */
export const PreviousIcon = line('PreviousIcon', 'M18 5l-8.5 7L18 19zM5.5 5v14', 26, 2.8);
export const NextIcon = line('NextIcon', 'M6 5l8.5 7L6 19zM18.5 5v14', 26, 2.8);

/** A plan that goes round. */
export const RhythmIcon = line('RhythmIcon', 'M4 11a8 8 0 0 1 14-4.5L20 9M20 4v5h-5M20 13a8 8 0 0 1-14 4.5L4 15M4 20v-5h5', 22, 2.4);

/** Everything else that can be done with a plan or a training. */
export const MoreIcon = line('MoreIcon', 'M5 12h.01M12 12h.01M19 12h.01', 22, 3);

/** How an exercise went so far. */
export const ChartIcon = line('ChartIcon', 'M4 19h16M5 15l4.5-5 3.5 3 6-7', 21, 2.4);

/** All rounds of an exercise done. */
export const RoundsDoneIcon = line('RoundsDoneIcon', 'M2.5 12.5l4 4 8-9M11 16l.5.5 9-9.5', 21, 2.4);

/** A row that opens a choice. */
export const ChooseIcon = line('ChooseIcon', 'm8 9.5 4-4 4 4M8 14.5l4 4 4-4', 20, 2.6);

/** A hint: a light bulb. */
export const BulbIcon = line('BulbIcon', 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z', 20, 2.2);
