// The accent colour the user picks in Settings → Appearance (#256). Any hue on the colour band
// becomes a full accent: the fill, a readable text colour and the colour drawn on the fill. The
// lightness is nudged step by step until WCAG AA (4.5 : 1) holds, so every hue stays legible.
import { darkTheme, lightTheme } from './colors';
import type { ThemeColors } from './colors';

/** The hue the band starts on: the lime of the default palette. */
export const DEFAULT_ACCENT_HUE = 82;

/** The highest hue the band offers; hues run from 0 to this, all the way round the colour wheel. */
export const MAX_ACCENT_HUE = 359;

/** The contrast WCAG AA asks of normal text. */
export const AA_CONTRAST = 4.5;

// Saturation and starting lightness (in %) of the derived colours: the design's in dark mode, pastel in light mode (#376).
const FILL_SATURATION = { dark: 72, light: 61 } as const;
const FILL_LIGHTNESS = { dark: 60, light: 72 } as const;
const TEXT_SATURATION = { dark: 80, light: 48 } as const;
const TEXT_LIGHTNESS = { dark: 70, light: 42 } as const;
const ON_FILL_SATURATION = 60;
const ON_FILL_LIGHTNESS = { dark: 10, light: 14 } as const;
// How far the lightness moves per step, and where it stops trying.
const LIGHTNESS_STEP = 2;
const MAX_FILL_LIGHTNESS = 85;
// Blue and red look darker than lime at the same lightness; light mode lifts them until all are as pastel.
const MIN_FILL_LUMINANCE = { dark: 0, light: 0.52 } as const;
const MIN_TEXT_LIGHTNESS = 5;
const MAX_TEXT_LIGHTNESS = 95;
// How strong the faint wash of the accent is.
const SOFT_ALPHA = { dark: 0.16, light: 0.36 } as const;

/** The accent's four colour roles, as a theme holds them. */
export type AccentColors = Pick<ThemeColors, 'primary' | 'primaryText' | 'onPrimary' | 'primarySoft'>;

/**
 * Converts a colour given as hue, saturation and lightness into #rrggbb.
 * @param hue - Hue in degrees, 0 to 360
 * @param saturation - Saturation in percent
 * @param lightness - Lightness in percent
 * @returns The colour as #rrggbb
 */
export const hslToHex = (hue: number, saturation: number, lightness: number): string => {
    const s = saturation / 100;
    const l = lightness / 100;
    const amount = s * Math.min(l, 1 - l);
    // The standard HSL formula: each channel is a clipped triangle wave over the hue.
    const channel = (offset: number): string => {
        const k = (offset + hue / 30) % 12;
        const value = l - amount * Math.max(-1, Math.min(k - 3, 9 - k, 1));
        return Math.round(value * 255).toString(16).padStart(2, '0');
    };
    return `#${channel(0)}${channel(8)}${channel(4)}`;
};

const channelsOf = (hex: string): [number, number, number] => {
    const value = parseInt(hex.slice(1), 16);
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
};

/**
 * The hue of a colour.
 * @param hex - The colour as #rrggbb
 * @returns Its hue in degrees, from 0 up to 360; 0 for a grey
 */
export const hueOf = (hex: string): number => {
    const [red, green, blue] = channelsOf(hex);
    const most = Math.max(red, green, blue);
    const range = most - Math.min(red, green, blue);
    if (range === 0) return 0;
    const sixths = most === red ? (green - blue) / range : most === green ? 2 + (blue - red) / range : 4 + (red - green) / range;
    return (sixths * 60 + 360) % 360;
};

/**
 * The relative luminance of a colour, as WCAG defines it.
 * @param hex - The colour as #rrggbb
 * @returns The luminance, 0 (black) to 1 (white)
 */
export const relativeLuminance = (hex: string): number => {
    const [red, green, blue] = channelsOf(hex).map((channel) => {
        const share = channel / 255;
        return share <= 0.03928 ? share / 12.92 : Math.pow((share + 0.055) / 1.055, 2.4);
    }) as [number, number, number];
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

/**
 * The WCAG contrast ratio between two colours.
 * @param first - One colour as #rrggbb
 * @param second - The other colour as #rrggbb
 * @returns The ratio, 1 to 21
 */
export const contrastRatio = (first: string, second: string): number => {
    const a = relativeLuminance(first);
    const b = relativeLuminance(second);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
};

const withAlpha = (hex: string, alpha: number): string => {
    const [red, green, blue] = channelsOf(hex);
    return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
};

/**
 * The accent colours for a hue: the fill is lifted until the dark colour on it reads at
 * {@link AA_CONTRAST}, and the text is moved away from the card colour until it does too.
 * @param hue - The chosen hue, 0 to {@link MAX_ACCENT_HUE}
 * @param isDarkMode - Whether the colours are for the dark theme
 * @returns The four accent colours
 */
export const deriveAccent = (hue: number, isDarkMode: boolean): AccentColors => {
    const mode = isDarkMode ? 'dark' : 'light';
    const card = isDarkMode ? darkTheme.surface : lightTheme.surface;
    const onPrimary = hslToHex(hue, ON_FILL_SATURATION, ON_FILL_LIGHTNESS[mode]);

    let fillLightness: number = FILL_LIGHTNESS[mode];
    let primary = hslToHex(hue, FILL_SATURATION[mode], fillLightness);
    const isTooDark = (): boolean => contrastRatio(onPrimary, primary) < AA_CONTRAST || relativeLuminance(primary) < MIN_FILL_LUMINANCE[mode];
    while (isTooDark() && fillLightness < MAX_FILL_LIGHTNESS) {
        fillLightness += LIGHTNESS_STEP;
        primary = hslToHex(hue, FILL_SATURATION[mode], fillLightness);
    }

    // On a dark card the text gets lighter, on a light card darker.
    let textLightness: number = TEXT_LIGHTNESS[mode];
    let primaryText = hslToHex(hue, TEXT_SATURATION[mode], textLightness);
    while (contrastRatio(primaryText, card) < AA_CONTRAST && textLightness > MIN_TEXT_LIGHTNESS && textLightness < MAX_TEXT_LIGHTNESS) {
        textLightness += isDarkMode ? LIGHTNESS_STEP : -LIGHTNESS_STEP;
        primaryText = hslToHex(hue, TEXT_SATURATION[mode], textLightness);
    }

    return { primary, primaryText, onPrimary, primarySoft: withAlpha(primary, SOFT_ALPHA[mode]) };
};

/**
 * The theme's colours with the chosen accent. Without a choice the palette stays as it is, so
 * the default keeps the lime of the design exactly.
 * @param theme - The dark or light palette
 * @param hue - The chosen hue, or null for the default accent
 * @param isDarkMode - Whether `theme` is the dark palette
 * @returns The palette with the accent applied
 */
export const applyAccent = (theme: ThemeColors, hue: number | null, isDarkMode: boolean): ThemeColors =>
    hue === null ? theme : { ...theme, ...deriveAccent(hue, isDarkMode) };

/**
 * A hue on the way from one to another, the shorter way round the colour wheel: a colour changing
 * along it stays as bright and full as both ends (#435).
 * @param from - The hue at 0
 * @param to - The hue at 1
 * @param share - How far along, from 0 to 1
 * @returns The hue in degrees, from 0 up to 360
 */
export const hueBetween = (from: number, to: number, share: number): number => {
    const FULL_CIRCLE = 360;
    // Between -180 and 180: the turn towards `to`.
    const turn = ((to - from + FULL_CIRCLE * 1.5) % FULL_CIRCLE) - FULL_CIRCLE / 2;
    return (from + turn * share + FULL_CIRCLE) % FULL_CIRCLE;
};

/** The name a hue goes by, as a key of the appearance page's texts. */
export type AccentName = 'coral' | 'orange' | 'mustard' | 'lime' | 'green' | 'turquoise' | 'skyBlue' | 'blue' | 'purple' | 'violet' | 'pink';

// Each name covers the hues below its bound, as in the design; past the last, coral again.
const NAME_BOUNDS: ReadonlyArray<[number, AccentName]> = [
    [15, 'coral'], [40, 'orange'], [62, 'mustard'], [100, 'lime'], [150, 'green'], [185, 'turquoise'],
    [215, 'skyBlue'], [245, 'blue'], [275, 'purple'], [310, 'violet'], [340, 'pink'],
];

/**
 * The colour's name for a hue, so a screen reader can say which colour is chosen.
 * @param hue - The hue, 0 to {@link MAX_ACCENT_HUE}
 * @returns The name's key
 */
export const accentName = (hue: number): AccentName => {
    for (const [bound, name] of NAME_BOUNDS) {
        if (hue < bound) return name;
    }
    return 'coral';
};

/**
 * Keeps a hue on the band: rounded and between 0 and {@link MAX_ACCENT_HUE}.
 * @param hue - Any number
 * @returns The hue on the band
 */
export const clampHue = (hue: number): number => Math.min(MAX_ACCENT_HUE, Math.max(0, Math.round(hue)));
