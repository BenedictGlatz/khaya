// Color themes for the app. The values come from the design refresh (#243,
// ADR 0024): one accent colour, everything else neutral and slightly warm.

/** Every color role a theme must fill. Both palettes implement this shape. */
export interface ThemeColors {
    /** The accent as a fill: bars, buttons, the weight curve, the active tab. */
    primary: string;
    /** The accent as text or a line on a card: links, accent figures, icons. */
    primaryText: string;
    /** Text and icons drawn on a `primary` fill. */
    onPrimary: string;
    /** A faint wash of the accent, behind an accent icon. */
    primarySoft: string;
    background: string;
    /** Cards and sheets. */
    surface: string;
    /** Raised parts inside a card: picture frames, small buttons, switches. */
    surfaceLight: string;
    /** The floating tab bar, a little lighter than the cards. */
    navBar: string;
    /** Dividers inside a card and the rims of small elements. */
    line: string;
    /** The rim of a card (dark mode) and of small elements. */
    edge: string;
    /** The empty part of a progress bar. */
    track: string;
    text: string;
    textSecondary: string;
    textMuted: string;
    success: string;
    /** "Too much": over the calorie target. */
    warning: string;
    /** Errors and delete buttons. */
    error: string;
    /** A soft wash of the error colour, behind a red icon. */
    errorSoft: string;
    protein: string;
    carbs: string;
    fat: string;
    overlay: string;
    /** The branch the chameleon walks along on the goal-phase card. */
    branch: string;
    /** The leaves on that branch. */
    leaf: string;
}

/** Dark theme color palette, the default. */
export const darkTheme: ThemeColors = {
    primary: '#B5E550', // Lime
    primaryText: '#C6EE6E',
    onPrimary: '#172200',
    primarySoft: 'rgba(181, 229, 80, 0.16)',

    background: '#131210',
    surface: '#1F1D1A',
    surfaceLight: '#2A2824',
    navBar: '#2B2824',
    line: '#36332D',
    edge: '#3B3832',
    track: '#34312B',

    text: '#F6F3EC',
    textSecondary: '#CFC9BC',
    textMuted: '#A39C8E',

    success: '#22C55E',
    warning: '#F2B455',
    error: '#FF8A80',
    errorSoft: 'rgba(255, 138, 128, 0.16)',

    protein: '#F59DBB',
    carbs: '#F2C46D',
    fat: '#8DB7FF',

    overlay: 'rgba(0, 0, 0, 0.55)',

    branch: '#7A5E47',
    leaf: '#7FA372',
};

/** Light theme color palette. */
export const lightTheme: ThemeColors = {
    primary: '#9BD23C', // Lime, a shade deeper for a light page
    primaryText: '#3D6A00',
    onPrimary: '#172200',
    primarySoft: 'rgba(155, 210, 60, 0.24)',

    background: '#F4F1EA',
    surface: '#FFFFFF',
    surfaceLight: '#F3F0E9',
    navBar: '#FFFFFF',
    line: '#E6E1D7',
    edge: '#EAE6DD',
    track: '#ECE7DC',

    text: '#1C1A16',
    textSecondary: '#4A463E',
    textMuted: '#6B665B',

    success: '#16A34A',
    warning: '#9A5A00',
    error: '#B42318',
    errorSoft: 'rgba(180, 35, 24, 0.12)',

    protein: '#B8336A',
    carbs: '#9A6200',
    fat: '#2D63C8',

    overlay: 'rgba(28, 26, 22, 0.35)',

    branch: '#A88466',
    leaf: '#6E9A62',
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
