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
 * Four tiles, for the cards of the start page.
 * @param props - Component props, see {@link SettingsIconProps}
 * @returns The icon
 */
export const TilesIcon = ({ color, size = DEFAULT_SIZE }: SettingsIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={STROKE_WIDTH} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M5.5 3.5h3a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2zM15.5 3.5h3a2 2 0 0 1 2 2v1a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2v-1a2 2 0 0 1 2-2zM15.5 11.5h3a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2zM5.5 15.5h3a2 2 0 0 1 2 2v1a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2v-1a2 2 0 0 1 2-2z" />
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
 * Two stars, for the AI chat.
 * @param props - Component props, see {@link SettingsIconProps}
 * @returns The icon
 */
export const StarsIcon = ({ color, size = DEFAULT_SIZE }: SettingsIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={STROKE_WIDTH} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M10 5.2C10.7 10 12.6 11.9 17.4 12.6C12.6 13.3 10.7 15.2 10 20C9.3 15.2 7.4 13.3 2.6 12.6C7.4 11.9 9.3 10 10 5.2Z" />
        <Path d="M18.3 2.8C18.6 4.9 19.4 5.7 21.5 6C19.4 6.3 18.6 7.1 18.3 9.2C18 7.1 17.2 6.3 15.1 6C17.2 5.7 18 4.9 18.3 2.8Z" />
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

/**
 * A painter's palette, for the appearance.
 * @param props - Component props, see {@link SettingsIconProps}
 * @returns The icon
 */
export const PaletteIcon = ({ color, size = DEFAULT_SIZE }: SettingsIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={STROKE_WIDTH} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.8 1.8-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8Z" />
        <Circle cx={7.5} cy={11} r={1} fill={color} />
        <Circle cx={10} cy={7} r={1} fill={color} />
        <Circle cx={14.5} cy={7} r={1} fill={color} />
        <Circle cx={17} cy={11} r={1} fill={color} />
    </Svg>
);

/**
 * A crescent moon, for the dark mode.
 * @param props - Component props, see {@link SettingsIconProps}
 * @returns The icon
 */
export const MoonIcon = ({ color, size = DEFAULT_SIZE }: SettingsIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={STROKE_WIDTH} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
    </Svg>
);

/**
 * A sun, for the light mode.
 * @param props - Component props, see {@link SettingsIconProps}
 * @returns The icon
 */
export const SunIcon = ({ color, size = DEFAULT_SIZE }: SettingsIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={STROKE_WIDTH} strokeLinecap="round" strokeLinejoin="round">
        <Circle cx={12} cy={12} r={4} />
        <Path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </Svg>
);

/**
 * A screen on a stand, for following the device's setting.
 * @param props - Component props, see {@link SettingsIconProps}
 * @returns The icon
 */
export const MonitorIcon = ({ color, size = DEFAULT_SIZE }: SettingsIconProps): ReactElement => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={STROKE_WIDTH} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM8 21h8M12 17v4" />
    </Svg>
);
