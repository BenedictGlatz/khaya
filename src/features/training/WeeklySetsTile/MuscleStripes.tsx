import React from 'react';
import type { ReactElement } from 'react';
import { Defs, Pattern, Rect } from 'react-native-svg';
import type { FigureColors } from './figureColors';

const STRIPE = { every: 11, width: 4.5 } as const;

/** Props of {@link MuscleStripes}. */
export interface MuscleStripesProps {
    /** What the muscles call it; one of its own for each drawing, as one in a page that is hidden meanwhile is not drawn. */
    id: string;
    paint: FigureColors;
}

/**
 * The striped filling of a muscle with too few sets, to be put into the figure's drawing.
 * @param props - Component props, see {@link MuscleStripesProps}
 * @returns The definition
 */
const MuscleStripes = ({ id, paint }: MuscleStripesProps): ReactElement => (
    <Defs>
        <Pattern id={id} width={STRIPE.every} height={STRIPE.every} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <Rect width={STRIPE.every} height={STRIPE.every} fill={paint.low.fill} />
            <Rect width={STRIPE.width} height={STRIPE.every} fill={paint.low.stripe} />
        </Pattern>
    </Defs>
);

export default MuscleStripes;
