import React from 'react';
import type { ReactElement } from 'react';
import { Text as SvgText } from 'react-native-svg';
import { FONT_FAMILY } from '@theme/typography';

/** Sizes of the words in the pyramid. They stay the same on every width. */
export const WORD_SIZE = { layer: 17, value: 14, block: 15, blockNote: 13, bonus: 20, sauna: 14 } as const;

/** Props of {@link Word}. */
export interface WordProps {
    x: number;
    /** The baseline. */
    y: number;
    size: number;
    color: string;
    font?: string;
    anchor?: 'start' | 'middle' | 'end';
    children: string;
}

/**
 * A line of words in the pyramid.
 * @param props - Component props, see {@link WordProps}
 * @returns The line
 */
export const Word = ({ x, y, size, color, font = FONT_FAMILY.body800, anchor = 'middle', children }: WordProps): ReactElement => (
    <SvgText x={x} y={y} fontSize={size} fill={color} fontFamily={font} textAnchor={anchor}>{children}</SvgText>
);
