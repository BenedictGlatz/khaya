/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { MIN_TOUCH_TARGET } from '@theme/surfaces';

/** Props of {@link SectionHeader}. */
export interface SectionHeaderProps {
    /** The section's name: Today, Weight. */
    title: string;
    /** Something to show right after the title, such as a small tag. */
    children?: ReactNode;
    /** The link on the right: Change, To the planner. Left out, there is none. */
    actionLabel?: string;
    onAction?: () => void;
    actionTestID?: string;
}

/**
 * The heading above a card (#243): the section's name on the left and, if
 * given, a link on the right that acts on the section.
 * @param props - Component props, see {@link SectionHeaderProps}
 * @returns The rendered heading row
 */
const SectionHeader = ({ title, children, actionLabel, onAction, actionTestID }: SectionHeaderProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);

    return (
        <View style={styles.row}>
            <Text style={styles.title} accessibilityRole="header">{title}</Text>
            {children}
            {actionLabel && onAction ? (
                <TouchableOpacity style={styles.action} onPress={onAction} accessibilityRole="link" testID={actionTestID}>
                    <Text style={styles.actionText}>{actionLabel}</Text>
                </TouchableOpacity>
            ) : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        minHeight: MIN_TOUCH_TARGET,
        marginBottom: 6,
    },
    title: {
        ...TEXT.section,
        color: colors.text,
    },
    // Pushed to the right edge; tall enough for a finger.
    action: {
        marginLeft: 'auto',
        minHeight: MIN_TOUCH_TARGET,
        justifyContent: 'center',
    },
    actionText: {
        ...TEXT.link,
        color: colors.primaryText,
    },
});

export default SectionHeader;
