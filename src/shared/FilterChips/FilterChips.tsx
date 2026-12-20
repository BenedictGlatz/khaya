/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY } from '@theme/typography';
import { MIN_TOUCH_TARGET, PAGE_PADDING, SMALL_EDGE_WIDTH } from '@theme/surfaces';

/** One chip of {@link FilterChips}. */
export interface FilterChip<Key extends string> {
    key: Key;
    label: string;
}

/** Props of {@link FilterChips}. */
export interface FilterChipsProps<Key extends string> {
    chips: readonly FilterChip<Key>[];
    selected: Key;
    onSelect: (key: Key) => void;
    /** Each chip's handle is this followed by `-` and its key. */
    testIDPrefix?: string;
}

/**
 * A row of round chips that filter a list (#243): one is chosen at a time,
 * filled in the text colour; the others are outlined. The row scrolls
 * sideways when it is wider than the screen, and runs to the screen's edges.
 * @param props - Component props, see {@link FilterChipsProps}
 * @returns The row
 */
const FilterChips = <Key extends string>({ chips, selected, onSelect, testIDPrefix }: FilterChipsProps<Key>): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    return (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroller} contentContainerStyle={styles.row}>
            {chips.map(chip => {
                const isSelected = chip.key === selected;
                return (
                    <TouchableOpacity
                        key={chip.key}
                        style={[styles.chip, isSelected ? styles.chipSelected : null]}
                        onPress={() => onSelect(chip.key)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isSelected }}
                        testID={testIDPrefix ? `${testIDPrefix}-${chip.key}` : undefined}
                    >
                        <Text style={[styles.label, isSelected ? styles.labelSelected : null]}>{chip.label}</Text>
                    </TouchableOpacity>
                );
            })}
        </ScrollView>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    scroller: { flexGrow: 0, marginHorizontal: -PAGE_PADDING },
    row: { gap: 8, paddingHorizontal: PAGE_PADDING },
    chip: {
        minHeight: MIN_TOUCH_TARGET,
        borderRadius: MIN_TOUCH_TARGET / 2,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.line,
        paddingHorizontal: 18,
        justifyContent: 'center',
    },
    chipSelected: {
        backgroundColor: colors.text,
        borderColor: colors.text,
    },
    label: {
        fontFamily: FONT_FAMILY.body800,
        fontSize: 15,
        color: colors.textSecondary,
    },
    labelSelected: {
        color: colors.background,
    },
});

export default FilterChips;
