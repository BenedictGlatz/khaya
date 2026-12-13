/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import { StyleSheet } from 'react-native';
import type { ThemeColors } from '@theme/colors';

/**
 * The styles every part of the settings screen shares: section titles, the
 * rounded setting cards, their labels, and the small number fields.
 * @param colors - The active theme's colors
 * @returns The style sheet
 */
export const createSettingsStyles = (colors: ThemeColors) => StyleSheet.create({
    section: {
        marginBottom: 32,
    },
    sectionTitle: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.textSecondary,
        letterSpacing: 1,
        marginBottom: 12,
    },
    settingItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: colors.surface,
        borderRadius: 12,
        padding: 16,
        marginBottom: 8,
    },
    settingText: {
        flex: 1,
        marginRight: 16,
    },
    settingLabel: {
        fontSize: 16,
        fontWeight: '500',
        color: colors.text,
        marginBottom: 4,
    },
    settingDescription: {
        fontSize: 13,
        color: colors.textSecondary,
    },
    numberInput: {
        minWidth: 72,
        textAlign: 'right',
        fontSize: 16,
        color: colors.text,
        fontWeight: '600',
        paddingVertical: 6,
        paddingHorizontal: 10,
        borderRadius: 8,
        backgroundColor: colors.surfaceLight,
    },
    settingButton: {
        backgroundColor: colors.surface,
        borderRadius: 12,
        padding: 16,
        alignItems: 'center',
        marginBottom: 8,
    },
    settingButtonText: {
        fontSize: 16,
        color: colors.primary,
        fontWeight: '500',
    },
});

/** The shared settings styles, as {@link createSettingsStyles} builds them. */
export type SettingsStyles = ReturnType<typeof createSettingsStyles>;
