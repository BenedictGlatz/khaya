/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FLOATING_BUTTON_BOTTOM } from '@core/constants';
import { PAGE_PADDING } from '@theme/surfaces';
import { PlusIcon } from '@shared/icons';

const BUTTON_SIZE = 56;

/** Props of {@link FloatingAddButton}. */
export interface FloatingAddButtonProps {
    onPress: () => void;
    /** What a screen reader says: Add dish, Add snack. */
    accessibilityLabel: string;
    testID?: string;
}

/**
 * The round accent button with a plus that floats in the bottom right corner
 * of a list page (#243): adds an ingredient, a dish, a snack.
 * @param props - Component props, see {@link FloatingAddButtonProps}
 * @returns The button
 */
const FloatingAddButton = ({ onPress, accessibilityLabel, testID }: FloatingAddButtonProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors, isDarkMode);
    return (
        <TouchableOpacity
            style={styles.button}
            onPress={onPress}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            testID={testID}
        >
            <PlusIcon color={colors.onPrimary} size={28} strokeWidth={2.5} />
        </TouchableOpacity>
    );
};

const createStyles = (colors: ThemeColors, isDarkMode: boolean) => StyleSheet.create({
    button: {
        position: 'absolute',
        right: PAGE_PADDING,
        bottom: FLOATING_BUTTON_BOTTOM,
        width: BUTTON_SIZE,
        height: BUTTON_SIZE,
        borderRadius: BUTTON_SIZE / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.primary,
        shadowColor: isDarkMode ? '#000000' : '#1C1A16',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: isDarkMode ? 0.4 : 0.15,
        shadowRadius: 8,
        elevation: 8,
    },
});

export default FloatingAddButton;
