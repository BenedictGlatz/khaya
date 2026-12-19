import React from 'react';
import type { ReactElement } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

/**
 * The magnifier at the start of the search field.
 * @param props - The icon's colour
 * @param props.color - Stroke colour
 * @returns The icon
 */
export const SearchIcon = ({ color }: { color: string }): ReactElement => (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
        <Circle cx={11} cy={11} r={7} stroke={color} strokeWidth={2.4} />
        <Path d="M16.5 16.5L21 21" stroke={color} strokeWidth={2.4} strokeLinecap="round" />
    </Svg>
);
