import { mixColors } from '@theme/colorMix';
import { darkTheme } from '@theme/colors';
import type { ThemeColors } from '@theme/colors';

// How much of the accent is in the page's colour in light mode. In dark mode that would be a muddy green, so there it is a grey.
const LIGHT_WASH = 0.24;

/** The colours of "Done!". */
export interface DoneColors {
    circle: string;
    circleEdge: string;
    ray: string;
    rayOpacity: number;
    shade: string;
    /** Of the leaves and dots, given out in turn. */
    leaves: readonly string[];
}

/**
 * The colours of "Done!".
 * @param colors - The theme's colours
 * @param isDarkMode - Whether the dark theme is on
 * @returns See {@link DoneColors}
 */
export const doneColors = (colors: ThemeColors, isDarkMode: boolean): DoneColors => ({
    ...(isDarkMode
        ? { circle: colors.surfaceLight, circleEdge: colors.edge, ray: colors.text, rayOpacity: 0.06, shade: 'rgba(0, 0, 0, 0.22)' }
        : { circle: mixColors(colors.background, colors.primary, LIGHT_WASH), circleEdge: 'transparent', ray: '#FFFFFF', rayOpacity: 0.34, shade: 'rgba(60, 80, 20, 0.16)' }),
    // Always the strong ones of the dark theme: pastel leaves would be lost on the pale page.
    leaves: [colors.primary, darkTheme.error, darkTheme.fat, colors.primary, darkTheme.carbs, darkTheme.protein],
});
