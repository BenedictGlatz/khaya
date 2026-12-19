/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';

const TAG_HEIGHT = 28;

/** Props of {@link Tag}. */
export interface TagProps {
    label: string;
    /** `accent`: on the faint accent wash, for something that stands out. */
    tone?: 'neutral' | 'accent';
    testID?: string;
}

/**
 * A small rounded label (#243): "As planned" beside Today, a shop section in
 * the shopping list.
 * @param props - Component props, see {@link TagProps}
 * @returns The tag
 */
const Tag = ({ label, tone = 'neutral', testID }: TagProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    return (
        <View style={[styles.tag, tone === 'accent' ? styles.accent : null]}>
            <Text style={[styles.text, tone === 'accent' ? styles.accentText : null]} testID={testID}>{label}</Text>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    tag: {
        height: TAG_HEIGHT,
        paddingHorizontal: 10,
        borderRadius: TAG_HEIGHT / 2,
        justifyContent: 'center',
        alignSelf: 'flex-start',
        backgroundColor: colors.surfaceLight,
        borderWidth: 1,
        borderColor: colors.line,
    },
    accent: {
        backgroundColor: colors.primarySoft,
        borderColor: colors.primarySoft,
    },
    text: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
    accentText: {
        color: colors.primaryText,
    },
});

export default Tag;
