import type { SetsStatus } from '@core/training';
import { hueOf } from '@theme/accent';
import type { ThemeColors } from '@theme/colors';
import { mixColors } from '@theme/colorMix';

// "Trained" is the accent on its way into the card, "optimal" in light mode the accent on its way into its text colour.
const TRAINED_INTO_CARD = 0.46;
const BEST_INTO_TEXT = 0.55;

/** A colour that says something is off, its darker stripe, and the same as text on a card. */
interface Signal {
    fill: string;
    stripe: string;
    text: string;
}

// Orange says "too little" and blue "too much". Where the accent, which says "optimal", is too close to one of them to tell them
// apart, pink stands in for it (ADR 0070).
const SIGNALS: Readonly<Record<'dark' | 'light', Readonly<Record<'orange' | 'blue' | 'pink', Signal>>>> = {
    dark: {
        orange: { fill: '#F2B455', stripe: '#DB9A3C', text: '#F2B455' },
        blue: { fill: '#89AFFC', stripe: '#6B93E4', text: '#89AFFC' },
        pink: { fill: '#F58CC8', stripe: '#D96BAC', text: '#F58CC8' },
    },
    light: {
        orange: { fill: '#F0AF72', stripe: '#DA9250', text: '#99592B' },
        blue: { fill: '#5F86D6', stripe: '#486CAB', text: '#486CAB' },
        pink: { fill: '#E796C1', stripe: '#CF74A6', text: '#A64A6D' },
    },
};
const NEAR_ORANGE = { from: 15, to: 65 } as const;
const NEAR_BLUE = { from: 185, to: 255 } as const;
const isWithin = (hue: number, { from, to }: { from: number; to: number }): boolean => hue >= from && hue <= to;

/** The colours of the figure and its legend. */
export interface FigureColors {
    body: string;
    muscle: Record<Exclude<SetsStatus, 'low'>, string>;
    /** "Too little" is striped, so that it can be told without its colour. */
    low: Signal;
    /** "Potentially too much". */
    high: Signal;
}

/**
 * The colours of the figure with the weekly sets.
 * @param colors - The theme's colours
 * @param isDarkMode - Whether the dark theme is on
 * @returns See {@link FigureColors}
 */
export const figureColors = (colors: ThemeColors, isDarkMode: boolean): FigureColors => {
    const { orange, blue, pink } = SIGNALS[isDarkMode ? 'dark' : 'light'];
    const accent = hueOf(colors.primary);
    const low = isWithin(accent, NEAR_ORANGE) ? pink : orange;
    const high = isWithin(accent, NEAR_BLUE) ? pink : blue;
    return isDarkMode ? {
        body: '#3F3B33',
        muscle: { untrained: '#575247', trained: mixColors(colors.primary, colors.surface, TRAINED_INTO_CARD), best: colors.primary, high: high.fill },
        low,
        high,
    } : {
        body: '#E4DAC8',
        muscle: { untrained: '#CFC3AE', trained: colors.primary, best: mixColors(colors.primary, colors.primaryText, BEST_INTO_TEXT), high: high.fill },
        low,
        high,
    };
};
