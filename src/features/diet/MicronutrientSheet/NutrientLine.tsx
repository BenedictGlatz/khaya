/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';

/** Props of {@link NutrientLine}. All texts arrive translated. */
export interface NutrientLineProps {
    name: string;
    /** The amount, and what it is compared with. */
    amount: string;
    /** What is worth knowing, one line each. */
    notes: readonly string[];
    /** The bar between the amount and the notes, or null while nothing is known. */
    children: ReactNode;
    testID: string;
}

/**
 * One line of the planner's nutrient sheet: the name and its amount, a bar, and notes below.
 * @param props - Component props, see {@link NutrientLineProps}
 * @returns The line
 */
const NutrientLine = ({ name, amount, notes, children, testID }: NutrientLineProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    return (
        <View style={styles.row} testID={testID}>
            <View style={styles.line}>
                <Text style={styles.name}>{name}</Text>
                <Text style={styles.amount}>{amount}</Text>
            </View>
            {children}
            {notes.map(note => <Text key={note} style={styles.note}>{note}</Text>)}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: {
        gap: 6,
        paddingVertical: 12,
        borderTopWidth: 1,
        borderTopColor: colors.line,
    },
    line: {
        flexDirection: 'row',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        gap: 12,
    },
    name: {
        ...TEXT.listItem,
        flexShrink: 1,
        color: colors.text,
    },
    amount: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
    note: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
});

export default NutrientLine;
