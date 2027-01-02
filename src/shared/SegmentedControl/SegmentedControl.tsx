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
const LARGE_OPTION_HEIGHT = 44;
const STRIP_PADDING = 3;
const NARROW_PADDING = 8;
// The strip on a surface in the accent colour, as the bar of the shopping list's header.
const STRIP_ON_ACCENT = 'rgba(0, 0, 0, 0.16)';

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
    /** Less room beside each label, so that three options fit beside a figure; with `stretch`, a longer label gets more of the width. */
    isNarrow?: boolean;
    /** Higher, on the page's colour: over the large fields of an exercise. */
    isLarge?: boolean;
    /**
     * `quiet`: the chosen option is raised on the card's colour instead of filled with the accent.
     * `onAccent`: for a surface in the accent colour, the chosen option filled with its text colour.
     */
    tone?: 'accent' | 'quiet' | 'onAccent';
}

/**
 * A switch between a few options (#243): month or year, and the like. The
 * chosen option is filled with the accent.
 * @param props - Component props, see {@link SegmentedControlProps}
 * @returns The switch
 */
const SegmentedControl = <Value extends string>({ options, selected, onSelect, stretch = false, isNarrow = false, isLarge = false, tone = 'accent' }: SegmentedControlProps<Value>): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const looks = {
        accent: { strip: null, selected: styles.optionSelected, selectedText: styles.textSelected, text: null },
        quiet: { strip: null, selected: styles.optionQuiet, selectedText: styles.textQuiet, text: null },
        onAccent: { strip: styles.stripOnAccent, selected: styles.optionOnAccent, selectedText: styles.textSelectedOnAccent, text: styles.textSelected },
    }[tone];
    return (
        <View style={[styles.strip, looks.strip, isLarge ? styles.stripLarge : null, stretch ? styles.stripStretch : null]} accessibilityRole="tablist">
            {options.map(option => {
                const isSelected = option.value === selected;
                return (
                    <TouchableOpacity
                        key={option.value}
                        style={[styles.option, stretch ? styles.optionStretch : null, isNarrow ? styles.optionNarrow : null, isLarge ? styles.optionLarge : null, isSelected ? looks.selected : null]}
                        onPress={isSelected ? () => onSelect(option.value) : withTapFeedback(() => onSelect(option.value))}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: isSelected }}
                        testID={option.testID}
                    >
                        <Text style={[styles.text, isLarge ? styles.textLarge : null, isSelected ? looks.selectedText : looks.text]} numberOfLines={1}>{option.label}</Text>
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
    stripLarge: { backgroundColor: colors.background, borderWidth: 0, borderRadius: (LARGE_OPTION_HEIGHT + 2 * STRIP_PADDING) / 2 },
    optionLarge: { height: LARGE_OPTION_HEIGHT, borderRadius: LARGE_OPTION_HEIGHT / 2 },
    textLarge: { fontSize: 15, color: colors.text },
    stripOnAccent: {
        backgroundColor: STRIP_ON_ACCENT,
        borderColor: 'transparent',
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
    optionNarrow: {
        flexBasis: 'auto',
        paddingHorizontal: NARROW_PADDING,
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
    optionOnAccent: {
        backgroundColor: colors.onPrimary,
    },
    textSelectedOnAccent: {
        color: colors.primary,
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
