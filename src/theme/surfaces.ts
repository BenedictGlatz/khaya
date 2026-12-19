// Shapes of the design refresh (#243, ADR 0024): how a card, a small element
// and the tab bar stand off the page. In dark mode a thick neutral rim does it,
// in light mode a soft shadow, since a thick rim on a light page looks like a
// colouring book.
import type { ViewStyle } from 'react-native';
import type { ThemeColors } from './colors';

/** Corner radius of a card. */
export const CARD_RADIUS = 28;

/** Inner padding of a card. */
export const CARD_PADDING = 18;

/** Width of a card's rim in dark mode. */
export const CARD_EDGE_WIDTH = 5;

/** Width of the rim of a small element inside a card: an icon button, a switch, a picture frame. */
export const SMALL_EDGE_WIDTH = 2;

/** Gap between two sections of a page. */
export const SECTION_GAP = 26;

/** Space left and right of a page's content. */
export const PAGE_PADDING = 20;

/** The smallest thing a finger should have to hit, in both directions. */
export const MIN_TOUCH_TARGET = 44;

/**
 * The look of a card: its fill, corners and how it stands off the page.
 * @param colors - The theme's colours
 * @param isDarkMode - Whether the dark theme is on
 * @returns Style to spread into the card's container
 */
export const cardSurface = (colors: ThemeColors, isDarkMode: boolean): ViewStyle => {
    const base: ViewStyle = { backgroundColor: colors.surface, borderRadius: CARD_RADIUS };
    if (isDarkMode) {
        return { ...base, borderWidth: CARD_EDGE_WIDTH, borderColor: colors.edge };
    }
    // Light mode: no rim, a soft shadow (0 4 14 at 7 % in the design).
    return {
        ...base,
        shadowColor: '#1C1A16',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.07,
        shadowRadius: 7,
        elevation: 3,
    };
};

/**
 * The look of a small element inside a card: an icon button, a switch, the
 * frame of a meal picture. Same in both themes.
 * @param colors - The theme's colours
 * @returns Style to spread into the element's container
 */
export const smallSurface = (colors: ThemeColors): ViewStyle => ({
    backgroundColor: colors.surfaceLight,
    borderWidth: SMALL_EDGE_WIDTH,
    borderColor: colors.edge,
});
