// The icons only the chat with the chameleon draws.
import React from 'react';
import type { ReactElement } from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

const SIZE = 24;
const LINE = { strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** Props of the icons. */
export interface AssistantIconProps {
    /** The line's colour. */
    color: string;
}

/**
 * A camera: takes a photo for the chameleon.
 * @param props - Component props, see {@link AssistantIconProps}
 * @returns The icon
 */
export const CameraIcon = ({ color }: AssistantIconProps): ReactElement => (
    <Svg width={SIZE} height={SIZE} viewBox="0 0 24 24" fill="none">
        <Path d="M4.5 7.5H7.300L9 5H15L16.700 7.500H19.500C20.600 7.500 21.500 8.400 21.500 9.500V17.500C21.500 18.600 20.600 19.500 19.500 19.500H4.500C3.400 19.500 2.500 18.600 2.500 17.500V9.500C2.500 8.400 3.400 7.500 4.500 7.500Z" stroke={color} strokeWidth={2.2} {...LINE} />
        <Circle cx={12} cy={13.2} r={3.6} stroke={color} strokeWidth={2.2} {...LINE} />
    </Svg>
);

/**
 * A microphone: speaks to the chameleon.
 * @param props - Component props, see {@link AssistantIconProps}
 * @returns The icon
 */
export const MicrophoneIcon = ({ color }: AssistantIconProps): ReactElement => (
    <Svg width={SIZE} height={SIZE} viewBox="0 0 24 24" fill="none">
        <Rect x={8.9} y={2.8} width={6.2} height={11.6} rx={3.1} stroke={color} strokeWidth={2.4} {...LINE} />
        <Path d="M5.400 11.600A6.600 6.600 0 0 0 18.600 11.600M12 18.200V21.200" stroke={color} strokeWidth={2.4} {...LINE} />
    </Svg>
);

/**
 * An arrow pointing up: sends what was written.
 * @param props - Component props, see {@link AssistantIconProps}
 * @returns The icon
 */
export const SendIcon = ({ color }: AssistantIconProps): ReactElement => (
    <Svg width={SIZE} height={SIZE} viewBox="0 0 24 24" fill="none">
        <Path d="M12 19.500V5M5.800 11.200L12 5L18.200 11.200" stroke={color} strokeWidth={2.8} {...LINE} />
    </Svg>
);
