import React, { useId } from 'react';
import type { ReactElement } from 'react';
import Svg, { G, Path } from 'react-native-svg';
import type { BodyPart, SetsStatus } from '@core/training';
import { useTheme } from '@theme/ThemeContext';
import MuscleStripes from './MuscleStripes';
import { figureColors } from './figureColors';
import { BACK_MUSCLES, BODY, FIGURE_BOX, FRONT_MUSCLES } from './figureShapes';

// The room between the two figures.
const GAP = 8;
const TOTAL_WIDTH = 2 * FIGURE_BOX.width + GAP;

/** Props of {@link BodyFigures}. */
export interface BodyFiguresProps {
    /** How well each body part is trained; one left out is untrained. */
    statusOf: ReadonlyMap<BodyPart, SetsStatus>;
    width: number;
    /** What the picture shows, for a screen reader. */
    label: string;
}

/**
 * The body from the front and the back, each muscle coloured by how well the week's sets train it.
 * @param props - Component props, see {@link BodyFiguresProps}
 * @returns The two figures side by side
 */
const BodyFigures = ({ statusOf, width, label }: BodyFiguresProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const stripes = `stripes-${useId().replace(/\W/g, '')}`;
    const paint = figureColors(colors, isDarkMode);
    const fillOf = (part: BodyPart): string => {
        const status = statusOf.get(part) ?? 'untrained';
        return status === 'low' ? `url(#${stripes})` : paint.muscle[status];
    };
    return (
        <Svg
            width={width}
            height={(width * FIGURE_BOX.height) / TOTAL_WIDTH}
            viewBox={`${FIGURE_BOX.x} ${FIGURE_BOX.y} ${TOTAL_WIDTH} ${FIGURE_BOX.height}`}
            accessibilityRole="image"
            accessibilityLabel={label}
        >
            <MuscleStripes id={stripes} paint={paint} />
            {[FRONT_MUSCLES, BACK_MUSCLES].map((muscles, side) => (
                <G key={side} transform={`translate(${side * (FIGURE_BOX.width + GAP)} 0)`}>
                    <Path d={BODY} fill={paint.body} />
                    {muscles.map(({ part, path }) => <Path key={part} d={path} fill={fillOf(part)} />)}
                </G>
            ))}
        </Svg>
    );
};

export default BodyFigures;
