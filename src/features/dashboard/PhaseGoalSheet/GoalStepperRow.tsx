/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { LIST_ITEM_RADIUS, smallSurface } from '@theme/surfaces';
import { TEXT } from '@theme/typography';

const ROW_HEIGHT = 64;

/** Props of {@link GoalStepperRow}. */
export interface GoalStepperRowProps {
    title: string;
    /** A line under the title. */
    note: string;
    /** The stepper or the buttons on the right. */
    children: ReactNode;
    testID?: string;
}

/**
 * A line of the sheet of a phase: what it is about on the left, what changes it on the right.
 * @param props - Component props, see {@link GoalStepperRowProps}
 * @returns The row
 */
const GoalStepperRow = ({ title, note, children, testID }: GoalStepperRowProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    return (
        <View style={styles.row} testID={testID}>
            <View style={styles.texts}>
                <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit>{title}</Text>
                <Text style={styles.note}>{note}</Text>
            </View>
            {children}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: {
        ...smallSurface(colors),
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        minHeight: ROW_HEIGHT,
        paddingVertical: 8,
        paddingLeft: 14,
        paddingRight: 8,
        borderRadius: LIST_ITEM_RADIUS,
    },
    texts: {
        flex: 1,
    },
    title: {
        ...TEXT.button,
        color: colors.text,
    },
    note: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
});

export default GoalStepperRow;
