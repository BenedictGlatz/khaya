/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY } from '@theme/typography';
import Card from '@shared/Card';

/** Props of {@link FormSection}. */
export interface FormSectionProps {
    /** The group's name, shown small and in capitals above its card. */
    title: string;
    /** The fields of the group. */
    children: ReactNode;
    testID?: string;
}

/**
 * A group of fields in a form (#243): its name small and in capitals, the fields together in a
 * card below it, as the ingredient form groups its basics, nutrition and prices.
 * @param props - Component props, see {@link FormSectionProps}
 * @returns The group
 */
const FormSection = ({ title, children, testID }: FormSectionProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    return (
        <View style={styles.section} testID={testID}>
            <Text style={styles.title} accessibilityRole="header">{title}</Text>
            <Card style={styles.card}>{children}</Card>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    section: {
        gap: 10,
    },
    title: {
        fontFamily: FONT_FAMILY.body800,
        fontSize: 13,
        letterSpacing: 1,
        textTransform: 'uppercase',
        color: colors.textSecondary,
        paddingHorizontal: 6,
    },
    card: {
        gap: 12,
    },
});

export default FormSection;
