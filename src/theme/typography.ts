// The app's two typefaces and the text styles built from them (#243, ADR 0024).
// Fredoka, round and bold, sets headings and big figures; Nunito sets the rest.
//
// A custom font is chosen by its family name alone, one name per weight
// (`Nunito_800ExtraBold`): `fontWeight` does not pick a weight of a loaded font,
// and on Android it can even fall back to the system font. So these styles set
// `fontFamily` and never `fontWeight`.
import type { TextStyle } from 'react-native';

/** The family name of each loaded font weight, as `fonts.ts` registers it. */
export const FONT_FAMILY = Object.freeze({
    display500: 'Fredoka_500Medium',
    display600: 'Fredoka_600SemiBold',
    display700: 'Fredoka_700Bold',
    body400: 'Nunito_400Regular',
    body600: 'Nunito_600SemiBold',
    body700: 'Nunito_700Bold',
    body800: 'Nunito_800ExtraBold',
} as const);

/** One text style: family, size and, where it matters, line height. */
type TextVariant = Pick<TextStyle, 'fontFamily' | 'fontSize' | 'lineHeight'>;

/**
 * The text styles of the design, from the biggest to the smallest. Colour is
 * left out: it comes from the theme where the style is used.
 */
export const TEXT = Object.freeze({
    /** The day's calories in the Today card: 1.440. */
    bigNumber: { fontFamily: FONT_FAMILY.display700, fontSize: 40, lineHeight: 44 },
    /** A figure heading a card: 95,6 kg. */
    cardNumber: { fontFamily: FONT_FAMILY.display700, fontSize: 32, lineHeight: 37 },
    /** The page title: the user's name on Start. */
    pageTitle: { fontFamily: FONT_FAMILY.display700, fontSize: 30, lineHeight: 33 },
    /** A section heading above a card: Today. */
    section: { fontFamily: FONT_FAMILY.display600, fontSize: 22, lineHeight: 26 },
    /** A title inside a card: Maintenance. */
    cardTitle: { fontFamily: FONT_FAMILY.display700, fontSize: 22, lineHeight: 26 },
    /** A meal's name. */
    meal: { fontFamily: FONT_FAMILY.body800, fontSize: 18, lineHeight: 22 },
    /** An entry of a list. */
    listItem: { fontFamily: FONT_FAMILY.body800, fontSize: 17, lineHeight: 21 },
    /** A button's label. */
    button: { fontFamily: FONT_FAMILY.body800, fontSize: 16, lineHeight: 20 },
    /** A link, or a figure next to its label. */
    link: { fontFamily: FONT_FAMILY.body800, fontSize: 15, lineHeight: 19 },
    /** Secondary text: Dinner · 1.628 kcal. */
    secondary: { fontFamily: FONT_FAMILY.body600, fontSize: 14, lineHeight: 19 },
    /** A small label: Next meal. */
    label: { fontFamily: FONT_FAMILY.body700, fontSize: 13, lineHeight: 17 },
    /** Chart axes. */
    axis: { fontFamily: FONT_FAMILY.body700, fontSize: 12, lineHeight: 15 },
    /** The tab bar's labels. */
    nav: { fontFamily: FONT_FAMILY.body800, fontSize: 11.5, lineHeight: 14 },
} satisfies Record<string, TextVariant>);
