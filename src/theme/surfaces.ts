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

/** Gap between two cards that stand without headings between them. */
export const CARD_GAP = 20;

/** Gap between two sections of a page. */
export const SECTION_GAP = 26;

/** Space left and right of a page's content. */
export const PAGE_PADDING = 20;

/** The smallest thing a finger should have to hit, in both directions. */
export const MIN_TOUCH_TARGET = 44;

/** Corners of an input field, and of anything that looks like one. */
export const FIELD_RADIUS = 18;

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

/**
 * The look of a menu that floats over a page: a small surface with a shadow under it.
 * @param colors - The theme's colours
 * @param isDarkMode - Whether the dark theme is on
 * @returns Style to spread into the menu's container
 */
export const menuSurface = (colors: ThemeColors, isDarkMode: boolean): ViewStyle => ({
    ...smallSurface(colors),
    borderRadius: 24,
    shadowColor: isDarkMode ? '#000000' : '#1C1A16',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: isDarkMode ? 0.45 : 0.14,
    shadowRadius: 12,
    elevation: 12,
});

/** The floating tab bar: a pill this high, with its corners fully round. */
export const NAV_BAR_HEIGHT = 70;

/** Space between the tab bar and the screen's sides. */
export const NAV_BAR_SIDE_GAP = 14;

/** Diameter of the accent circle behind the current tab's icon. */
export const NAV_ACTIVE_CIRCLE = 52;

/**
 * The look of the floating tab bar: a pill a little lighter than the cards,
 * with no rim and a shadow cast upwards onto the page.
 * @param colors - The theme's colours
 * @param isDarkMode - Whether the dark theme is on
 * @returns Style to spread into the bar's container
 */
export const navBarSurface = (colors: ThemeColors, isDarkMode: boolean): ViewStyle => ({
    backgroundColor: colors.navBar,
    height: NAV_BAR_HEIGHT,
    borderRadius: NAV_BAR_HEIGHT / 2,
    // The design: 0 -6 24 at 50 % black (dark), 0 -4 20 at 10 % (light).
    shadowColor: isDarkMode ? '#000000' : '#1C1A16',
    shadowOffset: { width: 0, height: isDarkMode ? -6 : -4 },
    shadowOpacity: isDarkMode ? 0.5 : 0.1,
    shadowRadius: isDarkMode ? 12 : 10,
    elevation: 8,
});

/** Corner radius of a list row: an ingredient, a dish, an item to buy. */
export const LIST_ITEM_RADIUS = 22;

/** Inner padding of a list row. */
export const LIST_ITEM_PADDING = 14;

/** Gap between two rows of a list. */
export const LIST_ITEM_GAP = 10;

/**
 * The look of a list row: a smaller card, so a long list does not turn into a
 * stack of thick frames. A thin rim in dark mode, the card's soft shadow in light mode.
 * @param colors - The theme's colours
 * @param isDarkMode - Whether the dark theme is on
 * @returns Style to spread into the row's container
 */
export const listItemSurface = (colors: ThemeColors, isDarkMode: boolean): ViewStyle => {
    const card = cardSurface(colors, isDarkMode);
    if (isDarkMode) return { ...card, borderRadius: LIST_ITEM_RADIUS, borderWidth: SMALL_EDGE_WIDTH };
    return { ...card, borderRadius: LIST_ITEM_RADIUS };
};
