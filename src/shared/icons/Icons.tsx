/**
 * The icons more than one feature draws: one drawing each, sized per call.
 * Icons only one feature uses stay in that feature's `<Feature>Icons.tsx`.
 */
import React from 'react';
import type { ReactElement } from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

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
 * A triangle pointing right, to start a training or a timer.
 * @param props - Component props, see {@link IconProps}
 * @returns The icon
 */
export const PlayIcon = ({ color, size = DEFAULT_SIZE, strokeWidth = 2.6 }: IconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M7 4.8v14.4a.8.8 0 0 0 1.2.7l11.6-7.2a.8.8 0 0 0 0-1.4L8.2 4.1A.8.8 0 0 0 7 4.8Z" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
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
 * A chevron pointing right: to the next week or month, or on a row that opens a page or sheet.
 * @param props - Component props, see {@link IconProps}
 * @returns The icon
 */
export const ChevronRightIcon = ({ color, size = DEFAULT_SIZE, strokeWidth = DEFAULT_STROKE_WIDTH }: IconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M9 18L15 12L9 6" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

/**
 * A chevron pointing down: on a name or row that opens a choice, or that is open.
 * @param props - Component props, see {@link IconProps}
 * @returns The icon
 */
export const ChevronDownIcon = ({ color, size = DEFAULT_SIZE, strokeWidth = DEFAULT_STROKE_WIDTH }: IconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M5 9L12 16L19 9" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

/**
 * A calendar page with a dot: the month calendar, and the dialog that picks a date.
 * @param props - Component props, see {@link IconProps}
 * @returns The icon
 */
export const CalendarIcon = ({ color, size = DEFAULT_SIZE, strokeWidth = DEFAULT_STROKE_WIDTH }: IconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Rect x="3" y="4" width="18" height="18" rx="2" stroke={color} strokeWidth={strokeWidth} />
        <Path d="M16 2V6M8 2V6M3 10H21" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
        <Circle cx="12" cy="16" r="1.5" fill={color} />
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

/**
 * A pencil, for renaming or correcting an item.
 * @param props - Component props, see {@link IconProps}
 * @returns The icon
 */
export const PencilIcon = ({ color, size = DEFAULT_SIZE, strokeWidth = DEFAULT_STROKE_WIDTH }: IconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z" />
        <Path d="M13.5 6.5l4 4" />
    </Svg>
);

/**
 * An arrow down onto a tray, for saving a backup file.
 * @param props - Component props, see {@link IconProps}
 * @returns The icon
 */
export const DownloadIcon = ({ color, size = DEFAULT_SIZE, strokeWidth = DEFAULT_STROKE_WIDTH }: IconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
    </Svg>
);

/**
 * A cloud, for the sync with the account.
 * @param props - Component props, see {@link IconProps}
 * @returns The icon
 */
export const CloudIcon = ({ color, size = DEFAULT_SIZE, strokeWidth = DEFAULT_STROKE_WIDTH }: IconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
    </Svg>
);

/**
 * A Wi-Fi fan struck through, for no connection.
 * @param props - Component props, see {@link IconProps}
 * @returns The icon
 */
export const OfflineIcon = ({ color, size = DEFAULT_SIZE, strokeWidth = DEFAULT_STROKE_WIDTH }: IconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M2 8.8a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 20h.01M3 3l18 18" />
    </Svg>
);

/**
 * A triangle with an exclamation mark, for a warning or an error.
 * @param props - Component props, see {@link IconProps}
 * @returns The icon
 */
export const WarningIcon = ({ color, size = DEFAULT_SIZE, strokeWidth = DEFAULT_STROKE_WIDTH }: IconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0ZM12 9v4M12 17h.01" />
    </Svg>
);

/**
 * Two arrows passing each other, for switching the goal phase.
 * @param props - Component props, see {@link IconProps}
 * @returns The icon
 */
export const SwitchIcon = ({ color, size = DEFAULT_SIZE, strokeWidth = DEFAULT_STROKE_WIDTH }: IconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4" />
    </Svg>
);

/**
 * Two arrows in a circle, for syncing now.
 * @param props - Component props, see {@link IconProps}
 * @returns The icon
 */
export const SyncIcon = ({ color, size = DEFAULT_SIZE, strokeWidth = DEFAULT_STROKE_WIDTH }: IconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M23 4V10H17M1 20V14H7M3.51 9A9 9 0 0 1 18.36 5.64L23 10M1 14L5.64 18.36A9 9 0 0 0 20.49 15" />
    </Svg>
);

/**
 * Two overlapping sheets, for copying a text.
 * @param props - Component props, see {@link IconProps}
 * @returns The icon
 */
export const CopyIcon = ({ color, size = DEFAULT_SIZE, strokeWidth = DEFAULT_STROKE_WIDTH }: IconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M10 8h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />
    </Svg>
);
