/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import type { AccessibilityRole, AccessibilityState, StyleProp, ViewStyle } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { CARD_PADDING, LIST_ITEM_PADDING, cardSurface, listItemSurface } from '@theme/surfaces';

/** Props of {@link Card}. */
export interface CardProps {
    children: ReactNode;
    /** A list row: smaller corners, padding and rim than a card on its own. */
    compact?: boolean;
    /** Makes the whole card a button. */
    onPress?: () => void;
    onLongPress?: () => void;
    /** Extra layout: gap, direction, margins. The surface itself comes from the theme. */
    style?: StyleProp<ViewStyle>;
    testID?: string;
    accessibilityLabel?: string;
    accessibilityHint?: string;
    accessibilityRole?: AccessibilityRole;
    accessibilityState?: AccessibilityState;
}

/**
 * The card of the design refresh (#243): the theme's card surface (a rim in
 * dark mode, a soft shadow in light mode) with its padding. Every screen
 * builds its sections and list rows on it, so they all look alike.
 * @param props - Component props, see {@link CardProps}
 * @returns The card
 */
const Card = ({
    children, compact = false, onPress, onLongPress, style, testID,
    accessibilityLabel, accessibilityHint, accessibilityRole, accessibilityState,
}: CardProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors, isDarkMode);
    const surface = compact ? styles.compact : styles.card;

    if (onPress || onLongPress) {
        return (
            <TouchableOpacity
                style={[surface, style]}
                onPress={onPress}
                onLongPress={onLongPress}
                activeOpacity={0.8}
                testID={testID}
                accessibilityRole={accessibilityRole ?? 'button'}
                accessibilityLabel={accessibilityLabel}
                accessibilityHint={accessibilityHint}
                accessibilityState={accessibilityState}
            >
                {children}
            </TouchableOpacity>
        );
    }
    return (
        <View
            style={[surface, style]}
            testID={testID}
            accessibilityRole={accessibilityRole}
            accessibilityLabel={accessibilityLabel}
            accessibilityState={accessibilityState}
        >
            {children}
        </View>
    );
};

const createStyles = (colors: ThemeColors, isDarkMode: boolean) => StyleSheet.create({
    card: {
        ...cardSurface(colors, isDarkMode),
        padding: CARD_PADDING,
    },
    compact: {
        ...listItemSurface(colors, isDarkMode),
        padding: LIST_ITEM_PADDING,
    },
});

export default Card;
