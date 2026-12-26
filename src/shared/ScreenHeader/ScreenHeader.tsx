/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';

/** Props of {@link ScreenHeader}. */
export interface ScreenHeaderProps {
    /** The page's name, large: Planner, Dishes; on Start the user's name. */
    title: string;
    /** A line above the title: the greeting on Start. */
    eyebrow?: string;
    /** A line below the title: the week of the shopping list. */
    subtitle?: string;
    /** Something of its own below the title: the plan's name on Training, which opens the plans. */
    below?: ReactNode;
    /** Buttons on the right, usually {@link IconButton}s. */
    children?: ReactNode;
    /** A button left of the title: the back arrow of a page opened from another. */
    leading?: ReactNode;
    titleTestID?: string;
}

/**
 * The top of a page in the design refresh (#243): its title on the left in
 * Fredoka, buttons on the right.
 * @param props - Component props, see {@link ScreenHeaderProps}
 * @returns The header row
 */
const ScreenHeader = ({ title, eyebrow, subtitle, below, children, leading, titleTestID }: ScreenHeaderProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    return (
        <View style={styles.row}>
            {leading}
            <View style={styles.texts}>
                {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
                <Text style={styles.title} accessibilityRole="header" numberOfLines={2} testID={titleTestID}>{title}</Text>
                {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
                {below}
            </View>
            {children ? <View style={styles.actions}>{children}</View> : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    texts: {
        flex: 1,
        gap: 2,
    },
    eyebrow: {
        fontFamily: FONT_FAMILY.body700,
        fontSize: 15,
        color: colors.textSecondary,
    },
    title: {
        ...TEXT.pageTitle,
        color: colors.text,
    },
    subtitle: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    actions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
});

export default ScreenHeader;
