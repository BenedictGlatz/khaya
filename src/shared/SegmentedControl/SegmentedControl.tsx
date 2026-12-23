/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY } from '@theme/typography';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';

// Sizes from the design: a raised strip holding the options, the chosen one filled.
const OPTION_HEIGHT = 38;
const STRIP_PADDING = 3;

/** One choice of a {@link SegmentedControl}. */
export interface SegmentOption<Value extends string> {
    value: Value;
    label: string;
    testID?: string;
}

/** Props of {@link SegmentedControl}. */
export interface SegmentedControlProps<Value extends string> {
    options: readonly SegmentOption<Value>[];
    selected: Value;
    onSelect: (value: Value) => void;
    /** Stretch over the whole width, each option an equal share. */
    stretch?: boolean;
    /** `quiet`: the chosen option is raised on the card's colour instead of filled with the accent. */
    tone?: 'accent' | 'quiet';
}

/**
 * A switch between a few options (#243): month or year, and the like. The
 * chosen option is filled with the accent.
 * @param props - Component props, see {@link SegmentedControlProps}
 * @returns The switch
 */
const SegmentedControl = <Value extends string>({ options, selected, onSelect, stretch = false, tone = 'accent' }: SegmentedControlProps<Value>): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    return (
        <View style={[styles.strip, stretch ? styles.stripStretch : null]} accessibilityRole="tablist">
            {options.map(option => {
                const isSelected = option.value === selected;
                const selectedLook = tone === 'quiet' ? styles.optionQuiet : styles.optionSelected;
                const selectedText = tone === 'quiet' ? styles.textQuiet : styles.textSelected;
                return (
                    <TouchableOpacity
                        key={option.value}
                        style={[styles.option, stretch ? styles.optionStretch : null, isSelected ? selectedLook : null]}
                        onPress={isSelected ? () => onSelect(option.value) : withTapFeedback(() => onSelect(option.value))}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: isSelected }}
                        testID={option.testID}
                    >
                        <Text style={[styles.text, isSelected ? selectedText : null]} numberOfLines={1}>{option.label}</Text>
                        {isSelected ? null : <HapticTap />}
                    </TouchableOpacity>
                );
            })}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    strip: {
        flexDirection: 'row',
        alignSelf: 'flex-start',
        padding: STRIP_PADDING,
        borderRadius: (OPTION_HEIGHT + 2 * STRIP_PADDING) / 2,
        backgroundColor: colors.surfaceLight,
        borderWidth: 1,
        borderColor: colors.line,
    },
    stripStretch: {
        alignSelf: 'stretch',
    },
    option: {
        height: OPTION_HEIGHT,
        paddingHorizontal: 14,
        borderRadius: OPTION_HEIGHT / 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    optionStretch: {
        flex: 1,
    },
    optionSelected: {
        backgroundColor: colors.primary,
    },
    text: {
        fontFamily: FONT_FAMILY.body800,
        fontSize: 14,
        color: colors.textSecondary,
    },
    textSelected: {
        color: colors.onPrimary,
    },
    optionQuiet: {
        backgroundColor: colors.surface,
        shadowColor: '#000000',
        shadowOpacity: 0.2,
        shadowRadius: 3,
        shadowOffset: { width: 0, height: 1 },
        elevation: 1,
    },
    textQuiet: {
        color: colors.text,
    },
});

export default SegmentedControl;
