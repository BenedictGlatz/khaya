import React from 'react';
import type { ReactElement } from 'react';
import { G, Path } from 'react-native-svg';
import { chameleonTones } from './chameleonTones';
import type { ChameleonShape } from './chameleonArt';

/** Props of {@link ChameleonShapes}. */
export interface ChameleonShapesProps {
    /** What to paint, back to front, from `chameleonArt.ts`. */
    shapes: readonly ChameleonShape[];
    /** The skin colour, as #RRGGBB: the accent. */
    color: string;
    /** The colour of the Zs of its sleep: the theme's secondary text. */
    markColor?: string;
}

/**
 * Paints shapes of the chameleon as an SVG group, for a parent `<Svg>`.
 * @param props - Component props, see {@link ChameleonShapesProps}
 * @returns The group
 */
const ChameleonShapes = ({ shapes, color, markColor }: ChameleonShapesProps): ReactElement => {
    const tones = chameleonTones(color, markColor);
    return (
        <G>
            {shapes.map((shape, index) => (
                <Path
                    key={index}
                    d={shape.d}
                    fill={shape.fill ? tones[shape.fill] : 'none'}
                    stroke={shape.stroke ? tones[shape.stroke] : undefined}
                    strokeWidth={shape.strokeWidth}
                    opacity={shape.opacity}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            ))}
        </G>
    );
};

export default ChameleonShapes;
