/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import { StyleSheet } from 'react-native';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';

// Alpha suffix for the tinted border of the name fields.
const INPUT_BORDER_ALPHA = '40';

/**
 * The styles the pages of the preset dialog share: titles, the name field,
 * the main button and the empty state.
 * @param colors - The active theme's colors
 * @returns The style sheet
 */
export const createPresetStyles = (colors: ThemeColors) => StyleSheet.create({
    title: {
        ...TEXT.cardTitle,
        marginBottom: 16,
        color: colors.text,
    },
    subtitle: {
        fontFamily: FONT_FAMILY.body600,
        fontSize: 14,
        marginBottom: 16,
        lineHeight: 20,
        color: colors.textSecondary,
    },
    input: {
        borderWidth: 1,
        borderRadius: 12,
        padding: 14,
        fontFamily: FONT_FAMILY.body600,
        fontSize: 15,
        marginBottom: 16,
        backgroundColor: colors.surface,
        color: colors.text,
        borderColor: colors.primary + INPUT_BORDER_ALPHA,
    },
    primaryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 14,
        borderRadius: 12,
        gap: 8,
        backgroundColor: colors.primary,
    },
    primaryButtonDisabled: {
        opacity: 0.5,
    },
    primaryButtonText: {
        fontSize: 15,
        fontFamily: FONT_FAMILY.body800,
        color: colors.onPrimary,
    },
    emptyState: {
        paddingVertical: 40,
        alignItems: 'center',
    },
    emptyText: {
        fontFamily: FONT_FAMILY.body600,
        fontSize: 14,
        textAlign: 'center',
        lineHeight: 22,
        color: colors.textSecondary,
    },
});
