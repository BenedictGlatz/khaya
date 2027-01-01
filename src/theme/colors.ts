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
    /** A switch's knob, and its track while it is off. */
    switchThumb: string;
    switchTrack: string;
    text: string;
    textSecondary: string;
    textMuted: string;
    success: string;
    /** "Too much" or "running low", as a fill: the bar over the calorie target, a low stock. */
    warning: string;
    /** The warning as text or an icon on a card. */
    warningText: string;
    /** A soft wash of the warning colour, behind an amber icon. */
    warningSoft: string;
    /** Errors and delete buttons, as a fill. */
    error: string;
    /** The error as text, an icon or a line on a card. */
    errorText: string;
    /** Text drawn on an `error` fill. */
    onError: string;
    /** A soft wash of the error colour, behind a red icon. */
    errorSoft: string;
    /** The macros as fills: their bars. */
    protein: string;
    carbs: string;
    fat: string;
    /** The macros as text on a card. In dark mode the fills read well enough to be the same. */
    proteinText: string;
    carbsText: string;
    fatText: string;
    overlay: string;
    /** Over the whole app behind the chameleon's bubble: darker than `overlay`, so that only the bubble is read. */
    backdrop: string;
    /** The thick rim of the chameleon's bubble, dark grey in both themes. */
    bubbleEdge: string;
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
    switchThumb: '#F6F3EC',
    switchTrack: '#2A2824',

    text: '#F6F3EC',
    textSecondary: '#CFC9BC',
    textMuted: '#A39C8E',

    success: '#22C55E',
    warning: '#F2B455',
    warningText: '#F2B455',
    warningSoft: 'rgba(242, 180, 85, 0.16)',
    error: '#FF8A80',
    errorText: '#FF8A80',
    onError: '#131210',
    errorSoft: 'rgba(255, 138, 128, 0.16)',

    protein: '#F59DBB',
    carbs: '#8DB7FF',
    fat: '#F2C46D',
    proteinText: '#F59DBB',
    carbsText: '#8DB7FF',
    fatText: '#F2C46D',

    overlay: 'rgba(0, 0, 0, 0.55)',
    backdrop: 'rgba(0, 0, 0, 0.66)',
    bubbleEdge: '#4A463E',

    branch: '#7A5E47',
    leaf: '#7FA372',
};

/** Light theme color palette: pastel fills on cream, with deeper shades of them for text (#376). */
export const lightTheme: ThemeColors = {
    primary: '#C8E38C', // Pastel lime
    primaryText: '#527021',
    onPrimary: '#29380B',
    primarySoft: 'rgba(200, 227, 140, 0.36)',

    background: '#F9F4EA',
    surface: '#FFFDF9',
    surfaceLight: '#F7F1E6',
    navBar: '#FFFDF9',
    line: '#ECE4D6',
    edge: '#EFE8DB',
    track: '#F0E9DC',
    switchThumb: '#FFFFFF',
    switchTrack: '#DED5C5',

    text: '#332E27',
    textSecondary: '#5A5348',
    textMuted: '#736B5E',

    success: '#A9D8B0',
    warning: '#F5C99A',
    warningText: '#99592B',
    warningSoft: 'rgba(245, 201, 154, 0.32)',
    error: '#F2B0A8',
    errorText: '#AD4A44',
    onError: '#4A1A16',
    errorSoft: 'rgba(242, 176, 168, 0.30)',

    protein: '#F3B3C8',
    carbs: '#B0C9F2',
    fat: '#F4D698',
    proteinText: '#A64A6D',
    carbsText: '#486CAB',
    fatText: '#85641F',

    overlay: 'rgba(51, 46, 39, 0.38)',
    backdrop: 'rgba(30, 27, 22, 0.62)',
    bubbleEdge: '#6B6459',

    branch: '#C2A48A',
    leaf: '#A5C79A',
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

/** The checkbox color of each main meal, and of the supplements, in the planner. The same in both themes. */
export const MEAL_SLOT_COLORS = Object.freeze({
    breakfast: '#9333EA', // Purple
    lunch: '#F59E0B', // Orange
    dinner: '#22C55E', // Green
    supplements: '#14B8A6', // Teal
} as const);

/** Snack checkbox colors, used in turn: snack 1 takes the first, snack 7 the first again. */
export const SNACK_COLORS: readonly string[] = Object.freeze(['#3B82F6', '#EC4899', '#8B5CF6', '#F97316', '#06B6D4', '#84CC16']);

