import type { SetsStatus } from '@core/training';
import type { ThemeColors } from '@theme/colors';
import { mixColors } from '@theme/colorMix';

// "Trained" is the accent on its way into the card, "optimal" in light mode the accent on its way into its text colour.
const TRAINED_INTO_CARD = 0.46;
const BEST_INTO_TEXT = 0.55;

/** The colours of the figure; `low` is a stripe of two. */
export interface FigureColors {
    body: string;
    muscle: Record<Exclude<SetsStatus, 'low'>, string>;
    low: { fill: string; stripe: string };
}

/**
 * The colours of the figure with the weekly sets.
 * @param colors - The theme's colours
 * @param isDarkMode - Whether the dark theme is on
 * @returns See {@link FigureColors}
 */
export const figureColors = (colors: ThemeColors, isDarkMode: boolean): FigureColors => (isDarkMode ? {
    body: '#3F3B33',
    muscle: { untrained: '#575247', trained: mixColors(colors.primary, colors.surface, TRAINED_INTO_CARD), best: colors.primary },
    low: { fill: '#F2B455', stripe: '#DB9A3C' },
} : {
    body: '#E4DAC8',
    muscle: { untrained: '#CFC3AE', trained: colors.primary, best: mixColors(colors.primary, colors.primaryText, BEST_INTO_TEXT) },
    low: { fill: '#F0AF72', stripe: '#DA9250' },
});
