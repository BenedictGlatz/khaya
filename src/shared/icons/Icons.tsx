/**
 * The icons more than one feature draws: one drawing each, sized per call.
 * Icons only one feature uses stay in that feature's `<Feature>Icons.tsx`.
 */
import React from 'react';
import type { ReactElement } from 'react';
import Svg, { Path } from 'react-native-svg';

/** Props of every shared icon. */
export interface IconProps {
    color: string;
    /** Width and height in points; 24 unless given. */
    size?: number;
    /** Line width in the 24-unit drawing; 2 unless given. */
    strokeWidth?: number;
}

const DEFAULT_SIZE = 24;
const DEFAULT_STROKE_WIDTH = 2;

/**
 * A tick, for checked boxes.
 * @param props - Component props, see {@link IconProps}
 * @returns The icon
 */
export const CheckIcon = ({ color, size = DEFAULT_SIZE, strokeWidth = DEFAULT_STROKE_WIDTH }: IconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M20 6L9 17L4 12" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

/**
 * A plus sign, for add buttons.
 * @param props - Component props, see {@link IconProps}
 * @returns The icon
 */
export const PlusIcon = ({ color, size = DEFAULT_SIZE, strokeWidth = DEFAULT_STROKE_WIDTH }: IconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M12 5V19M5 12H19" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    </Svg>
);

/**
 * A cross, for close and remove buttons.
 * @param props - Component props, see {@link IconProps}
 * @returns The icon
 */
export const CloseIcon = ({ color, size = DEFAULT_SIZE, strokeWidth = DEFAULT_STROKE_WIDTH }: IconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M18 6L6 18M6 6L18 18" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    </Svg>
);

/**
 * A waste bin, for delete buttons.
 * @param props - Component props, see {@link IconProps}
 * @returns The icon
 */
export const TrashIcon = ({ color, size = DEFAULT_SIZE, strokeWidth = DEFAULT_STROKE_WIDTH }: IconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
            d="M3 6H21M19 6V20C19 21.1 18.1 22 17 22H7C5.9 22 5 21.1 5 20V6M8 6V4C8 2.9 8.9 2 10 2H14C15.1 2 16 2.9 16 4V6"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
);

/**
 * A left arrow, for back buttons.
 * @param props - Component props, see {@link IconProps}
 * @returns The icon
 */
export const BackIcon = ({ color, size = DEFAULT_SIZE, strokeWidth = DEFAULT_STROKE_WIDTH }: IconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M19 12H5M12 19L5 12L12 5" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

/**
 * A minus sign, for chosen items that will be removed.
 * @param props - Component props, see {@link IconProps}
 * @returns The icon
 */
export const MinusIcon = ({ color, size = DEFAULT_SIZE, strokeWidth = DEFAULT_STROKE_WIDTH }: IconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M5 12H19" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    </Svg>
);

/**
 * Three lines, for a handle that drags a row to another place.
 * @param props - Component props, see {@link IconProps}
 * @returns The icon
 */
export const GripIcon = ({ color, size = DEFAULT_SIZE, strokeWidth = DEFAULT_STROKE_WIDTH }: IconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M5 8H19M5 12H19M5 16H19" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    </Svg>
);
