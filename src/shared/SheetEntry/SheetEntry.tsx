/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { MIN_TOUCH_TARGET, smallSurface } from '@theme/surfaces';
import { ChevronRightIcon } from '@shared/icons';

// The accent circle behind the entry's icon, and the rounding of an entry.
const ICON_CIRCLE = 52;
const ENTRY_RADIUS = 24;

/** Props of {@link SheetEntry}. */
export interface SheetEntryProps {
    title: string;
    /** A line under the title: what the entry does or stands for. */
    subtitle?: string;
    /** The icon on the accent circle, in `onPrimary`. */
    icon: ReactElement;
    onPress: () => void;
    testID?: string;
}

/**
 * One choice in a sheet that asks what to do: an icon on the accent, a title
 * with a line under it, and an arrow.
 * @param props - Component props, see {@link SheetEntryProps}
 * @returns The entry
 */
const SheetEntry = ({ title, subtitle, icon, onPress, testID }: SheetEntryProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    return (
        <TouchableOpacity style={styles.entry} onPress={onPress} activeOpacity={0.7} accessibilityRole="button" testID={testID}>
            <View style={styles.icon}>{icon}</View>
            <View style={styles.text}>
                <Text style={styles.title}>{title}</Text>
                {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
            </View>
            <ChevronRightIcon color={colors.textSecondary} size={20} />
        </TouchableOpacity>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    entry: {
        ...smallSurface(colors),
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        minHeight: MIN_TOUCH_TARGET,
        paddingVertical: 14,
        paddingLeft: 14,
        paddingRight: 16,
        borderRadius: ENTRY_RADIUS,
    },
    icon: {
        width: ICON_CIRCLE,
        height: ICON_CIRCLE,
        borderRadius: ICON_CIRCLE / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.primary,
    },
    text: {
        flex: 1,
        gap: 2,
    },
    title: {
        ...TEXT.cardTitle,
        fontSize: 18,
        lineHeight: 22,
        color: colors.text,
    },
    subtitle: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
});

export default SheetEntry;
