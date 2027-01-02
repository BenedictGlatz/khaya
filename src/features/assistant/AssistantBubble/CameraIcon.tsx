import React from 'react';
import type { ReactElement } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

const SIZE = 24;

/**
 * A camera: takes a photo for the chameleon.
 * @param props - Component props
 * @param props.color - The line's colour
 * @returns The icon
 */
const CameraIcon = ({ color }: { color: string }): ReactElement => {
    const line = { stroke: color, strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
    return (
        <Svg width={SIZE} height={SIZE} viewBox="0 0 24 24" fill="none">
            <Path d="M4.5 7.5H7.300L9 5H15L16.700 7.500H19.500C20.600 7.500 21.500 8.400 21.500 9.500V17.500C21.500 18.600 20.600 19.500 19.500 19.500H4.500C3.400 19.500 2.500 18.600 2.500 17.500V9.500C2.500 8.400 3.400 7.500 4.500 7.500Z" {...line} />
            <Circle cx={12} cy={13.2} r={3.6} {...line} />
        </Svg>
    );
};

export default CameraIcon;
