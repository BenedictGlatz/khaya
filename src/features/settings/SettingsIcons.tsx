import React from 'react';
import type { ReactElement } from 'react';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

/** Props of the settings icons. */
export interface SettingsIconProps {
    color: string;
    size?: number;
}

const DEFAULT_SIZE = 20;
const STROKE_WIDTH = 2;

/**
 * An arrow pointing right, for a row that opens a page of its own.
 * @param props - Component props, see {@link SettingsIconProps}
 * @returns The icon
 */
export const ChevronIcon = ({ color, size = DEFAULT_SIZE }: SettingsIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M9 6L15 12L9 18" stroke={color} strokeWidth={STROKE_WIDTH} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

/**
 * A cog, for the general settings.
 * @param props - Component props, see {@link SettingsIconProps}
 * @returns The icon
 */
export const GearIcon = ({ color, size = DEFAULT_SIZE }: SettingsIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={STROKE_WIDTH} strokeLinecap="round" strokeLinejoin="round">
        <Circle cx={12} cy={12} r={3} />
        <Path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
    </Svg>
);

/**
 * A speech bubble, for Claude.
 * @param props - Component props, see {@link SettingsIconProps}
 * @returns The icon
 */
export const ChatIcon = ({ color, size = DEFAULT_SIZE }: SettingsIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={STROKE_WIDTH} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
        <Path d="M8.5 11h7M8.5 14.5h4" />
    </Svg>
);

/**
 * A stack of discs, for the data and its backup.
 * @param props - Component props, see {@link SettingsIconProps}
 * @returns The icon
 */
export const DatabaseIcon = ({ color, size = DEFAULT_SIZE }: SettingsIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={STROKE_WIDTH} strokeLinecap="round" strokeLinejoin="round">
        <Ellipse cx={12} cy={5.5} rx={8} ry={3} />
        <Path d="M4 5.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" />
    </Svg>
);

/**
 * An arrow turning back, for resetting data.
 * @param props - Component props, see {@link SettingsIconProps}
 * @returns The icon
 */
export const ResetIcon = ({ color, size = DEFAULT_SIZE }: SettingsIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={STROKE_WIDTH} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
        <Path d="M3 3v5h5" />
    </Svg>
);

/**
 * An arrow down onto a tray, for saving a backup file.
 * @param props - Component props, see {@link SettingsIconProps}
 * @returns The icon
 */
export const DownloadIcon = ({ color, size = DEFAULT_SIZE }: SettingsIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={STROKE_WIDTH} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
    </Svg>
);

/**
 * An arrow up from a tray, for restoring from a backup file.
 * @param props - Component props, see {@link SettingsIconProps}
 * @returns The icon
 */
export const UploadIcon = ({ color, size = DEFAULT_SIZE }: SettingsIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={STROKE_WIDTH} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M12 20V9M7 14l5-5 5 5M5 4h14" />
    </Svg>
);

/**
 * A sprout, for the sample data.
 * @param props - Component props, see {@link SettingsIconProps}
 * @returns The icon
 */
export const SproutIcon = ({ color, size = DEFAULT_SIZE }: SettingsIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={STROKE_WIDTH} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M12 21v-9M12 12c0-4-3-6-7-6 0 4 3 6 7 6ZM12 14c0-4 3-6 7-6 0 4-3 6-7 6Z" />
    </Svg>
);
