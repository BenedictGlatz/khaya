// Color themes for the app

/** Every color role a theme must fill. Both palettes implement this shape. */
export interface ThemeColors {
    primary: string;
    primaryDark: string;
    /** Text and icons drawn on a `primary` fill. */
    onPrimary: string;
    background: string;
    surface: string;
    surfaceLight: string;
    text: string;
    textSecondary: string;
    textMuted: string;
    success: string;
    warning: string;
    error: string;
    protein: string;
    carbs: string;
    fat: string;
    overlay: string;
}

/** Dark theme color palette */
export const darkTheme: ThemeColors = {
    // Primary colors
    primary: '#A3E635', // Lime green
    primaryDark: '#84CC16',
    onPrimary: '#0F0F0F',

    // Background colors
    background: '#0F0F0F',
    surface: '#1A1A1A',
    surfaceLight: '#2A2A2A',

    // Text colors
    text: '#FFFFFF',
    textSecondary: '#9CA3AF',
    textMuted: '#6B7280',

    // Status colors
    success: '#22C55E',
    warning: '#F59E0B',
    error: '#EF4444',

    // Macro colors
    protein: '#EC4899', // Pink
    carbs: '#F59E0B', // Orange
    fat: '#A855F7', // Purple

    // Overlay
    overlay: 'rgba(0, 0, 0, 0.7)',
};

/** Light theme color palette */
export const lightTheme: ThemeColors = {
    // Primary colors
    primary: '#65A30D', // Darker lime green for light mode
    primaryDark: '#4D7C0F',
    onPrimary: '#0F0F0F',

    // Background colors
    background: '#F5F5F5',
    surface: '#FFFFFF',
    surfaceLight: '#E5E5E5',

    // Text colors
    text: '#1F2937',
    textSecondary: '#4B5563',
    textMuted: '#9CA3AF',

    // Status colors
    success: '#16A34A',
    warning: '#D97706',
    error: '#DC2626',

    // Macro colors
    protein: '#DB2777', // Pink
    carbs: '#D97706', // Orange
    fat: '#9333EA', // Purple

    // Overlay
    overlay: 'rgba(0, 0, 0, 0.5)',
};

// Deliberately no default export. A frozen `colors = darkTheme` used to be
// exported here for convenience, and every component that imported it silently
// ignored light mode. Take colours from useTheme() instead.

/**
 * The dot that marks each goal phase in the phase picker. The same in both
 * themes, since the phases are recognised by these colors.
 */
export const PHASE_COLORS = Object.freeze({
    bulk: '#3B82F6', // Blue
    cut: '#EC4899', // Pink
    maintenance: '#A3E635', // Lime green
} as const);

/** The cyan → purple → pink gradient of the phase progress bar and the weight chart. */
export const ACCENT_GRADIENT = Object.freeze({
    cyan: '#22D3EE',
    blue: '#3B82F6',
    purple: '#A855F7',
    pink: '#EC4899',
} as const);

/** The checkbox color of each main meal in the planner. The same in both themes. */
export const MEAL_SLOT_COLORS = Object.freeze({
    breakfast: '#9333EA', // Purple
    lunch: '#F59E0B', // Orange
    dinner: '#22C55E', // Green
} as const);

/** Snack checkbox colors, used in turn: snack 1 takes the first, snack 7 the first again. */
export const SNACK_COLORS: readonly string[] = Object.freeze(['#3B82F6', '#EC4899', '#8B5CF6', '#F97316', '#06B6D4', '#84CC16']);

/** Accent of the "load preset" and "create preset" entries in the preset menu. */
export const PRESET_ACTION_COLORS = Object.freeze({
    load: '#3B82F6', // Blue
    create: '#22C55E', // Green
} as const);
