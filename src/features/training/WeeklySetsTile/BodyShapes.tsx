import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import Svg, { G, Path } from 'react-native-svg';
import type { BodyPart } from '@core/training';
import { BACK_MUSCLES, BODY, FIGURE_BOX, FRONT_MUSCLES } from './figureShapes';

// The room between the two figures.
const GAP = 8;
const TOTAL_WIDTH = 2 * FIGURE_BOX.width + GAP;

/** Props of {@link BodyShapes}. */
export interface BodyShapesProps {
    body: string;
    fillOf: (part: BodyPart) => string;
    width: number;
    /** What the picture shows, for a screen reader. */
    label: string;
    /** Definitions the fillings refer to. */
    children?: ReactNode;
    /** Makes the muscles tappable. */
    onPart?: (part: BodyPart) => void;
}

/**
 * The body from the front and the back, each muscle in the colour it is given.
 * @param props - Component props, see {@link BodyShapesProps}
 * @returns The two figures side by side
 */
const BodyShapes = ({ body, fillOf, width, label, children, onPart }: BodyShapesProps): ReactElement => (
    <Svg
        width={width}
        height={(width * FIGURE_BOX.height) / TOTAL_WIDTH}
        viewBox={`${FIGURE_BOX.x} ${FIGURE_BOX.y} ${TOTAL_WIDTH} ${FIGURE_BOX.height}`}
        accessibilityRole="image"
        accessibilityLabel={label}
    >
        {children}
        {[FRONT_MUSCLES, BACK_MUSCLES].map((muscles, side) => (
            <G key={side} transform={`translate(${side * (FIGURE_BOX.width + GAP)} 0)`}>
                <Path d={BODY} fill={body} />
                {muscles.map(({ part, path }) => (
                    <Path key={part} d={path} fill={fillOf(part)} {...(onPart ? { onPress: () => onPart(part), testID: `figure-${side}-${part}` } : {})} />
                ))}
            </G>
        ))}
    </Svg>
);

export default BodyShapes;
