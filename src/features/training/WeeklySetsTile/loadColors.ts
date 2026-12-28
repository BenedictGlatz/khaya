import type { LoadLevel } from '@core/training';

// How much endurance demands a muscle: steps of one neutral tone, as the accent, orange and blue all speak of sets (ADR 0073).
const LOAD_COLORS: Readonly<Record<'dark' | 'light', Readonly<Record<LoadLevel | 'none', string>>>> = {
    dark: { high: '#F6F3EC', medium: '#ABA598', light: '#787264', none: '#4B473D' },
    light: { high: '#453F36', medium: '#8C8272', light: '#B7AB97', none: '#D8CCB6' },
};

/**
 * The colours of the figure and the bars that show endurance: the stronger the tone, the more it demands the muscle.
 * @param isDarkMode - Whether the dark theme is on
 * @returns A colour for each step, and for muscles it does not demand
 */
export const loadColors = (isDarkMode: boolean): Readonly<Record<LoadLevel | 'none', string>> => LOAD_COLORS[isDarkMode ? 'dark' : 'light'];
