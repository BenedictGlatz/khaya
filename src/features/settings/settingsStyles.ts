/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import { StyleSheet } from 'react-native';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { LIST_ITEM_GAP, LIST_ITEM_PADDING, SECTION_GAP, listItemSurface, smallSurface } from '@theme/surfaces';

/**
 * The styles every part of the settings screen shares: section titles, the
 * rounded setting cards, their labels, and the small number fields.
 * @param colors - The active theme's colors
 * @param isDarkMode - Whether the dark theme is on, which draws the cards with a rim instead of a shadow
 * @returns The style sheet
 */
export const createSettingsStyles = (colors: ThemeColors, isDarkMode: boolean) => StyleSheet.create({
    section: {
        marginBottom: 28,
    },
    // Written in capitals by the texts themselves: a small label above the cards.
    sectionTitle: {
        ...TEXT.label,
        color: colors.textSecondary,
        letterSpacing: 1,
        marginBottom: 10,
        marginLeft: 4,
    },
    settingItem: {
        ...listItemSurface(colors, isDarkMode),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: LIST_ITEM_PADDING + 2,
        marginBottom: LIST_ITEM_GAP,
    },
    settingText: {
        flex: 1,
        marginRight: 16,
    },
    settingLabel: {
        ...TEXT.link,
        color: colors.text,
        marginBottom: 2,
    },
    settingDescription: {
        ...TEXT.label,
        fontFamily: FONT_FAMILY.body600,
        color: colors.textSecondary,
    },
    numberInput: {
        ...smallSurface(colors),
        fontFamily: FONT_FAMILY.body800,
        fontSize: 16,
        // A fixed width: on the web a text field is otherwise as wide as 20 characters.
        width: 88,
        textAlign: 'right',
        color: colors.text,
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 14,
    },
    settingButton: {
        ...listItemSurface(colors, isDarkMode),
        padding: LIST_ITEM_PADDING + 2,
        alignItems: 'center',
        marginBottom: LIST_ITEM_GAP,
    },
    settingButtonText: {
        ...TEXT.link,
        color: colors.primaryText,
    },
    // A setting inside a card of the redesign (#243): rows share the card, a line between them.
    cardRow: {
        paddingVertical: 14,
    },
    cardRowInline: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    cardRowDivider: {
        borderTopWidth: 1.5,
        borderTopColor: colors.line,
    },
    cardRowText: {
        flex: 1,
    },
    cardRowTitle: {
        ...TEXT.cardTitle,
        fontSize: 17,
        lineHeight: 22,
        color: colors.text,
    },
    cardRowHint: {
        ...TEXT.label,
        fontFamily: FONT_FAMILY.body600,
        color: colors.textSecondary,
        marginTop: 2,
    },
});

/** The shared settings styles, as {@link createSettingsStyles} builds them. */
export type SettingsStyles = ReturnType<typeof createSettingsStyles>;

/** Layout of the redesigned settings pages (#243), the same in every theme. */
export const settingsPageStyles = StyleSheet.create({
    section: {
        marginBottom: SECTION_GAP - 6,
    },
    // A card of rows: the rows bring their own height, so only the sides are padded.
    rowsCard: {
        paddingVertical: 0,
    },
});
