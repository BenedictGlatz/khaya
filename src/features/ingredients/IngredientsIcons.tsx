/**
 * The icons only the ingredients draw; icons other features share come from `@shared/icons`.
 */
import React from 'react';
import type { ReactElement } from 'react';
import Svg, { Path } from 'react-native-svg';

/** Props of the ingredients' icons. */
export interface IngredientsIconProps {
    color: string;
    /** Width and height in points. */
    size?: number;
}

const DEFAULT_SIZE = 18;
const STROKE_WIDTH = 2;

/**
 * A pencil, for renaming a store section.
 * @param props - Component props, see {@link IngredientsIconProps}
 * @returns The icon
 */
export const PencilIcon = ({ color, size = DEFAULT_SIZE }: IngredientsIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z" stroke={color} strokeWidth={STROKE_WIDTH} strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M13.5 6.5l4 4" stroke={color} strokeWidth={STROKE_WIDTH} strokeLinecap="round" />
    </Svg>
);
