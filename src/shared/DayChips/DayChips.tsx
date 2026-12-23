/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY } from '@theme/typography';
import { SMALL_EDGE_WIDTH } from '@theme/surfaces';

const DEFAULT_SIZE = 40;
const DOT_SIZE = 5;

/** The weekdays Monday first, with their `Date.getDay()` numbers and `common:weekday_*` keys. */
export const WEEKDAYS_FROM_MONDAY = [
    { value: 1, key: 'mon' },
    { value: 2, key: 'tue' },
    { value: 3, key: 'wed' },
    { value: 4, key: 'thu' },
    { value: 5, key: 'fri' },
    { value: 6, key: 'sat' },
    { value: 0, key: 'sun' },
] as const;

/** One chip: the value it stands for and its short name. */
export interface DayChip {
    value: number;
    label: string;
    /** A dot under the name, e.g. for a day that already holds something. */
    marked?: boolean;
    /** What a screen reader says instead of the name. */
    accessibilityLabel?: string;
    /** Faint and not to be tapped. */
    disabled?: boolean;
    testID?: string;
}

/** Props of {@link DayChips}. */
export interface DayChipsProps {
    days: DayChip[];
    /** The value of the chosen chip, or of all chosen ones (with the role `checkbox`). */
    selected: number | readonly number[];
    onSelect: (value: number) => void;
    /** Height of a chip in points; 40 unless given. */
    size?: number;
    /** Tabs switch what the page below shows; radios choose a setting; checkboxes choose any number of days. */
    role?: 'tab' | 'radio' | 'checkbox';
}

/**
 * A row of round day chips across the width (#243), the chosen one filled in
 * the accent: the shopping day in the profile and settings, the days of a
 * preset being built, the weekly sauna days.
 * @param props - Component props, see {@link DayChipsProps}
 * @returns The row of chips
 */
const DayChips = ({ days, selected, onSelect, size = DEFAULT_SIZE, role = 'radio' }: DayChipsProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const chosen = typeof selected === 'number' ? [selected] : selected;
    const rowRole = { tab: 'tablist', radio: 'radiogroup', checkbox: undefined } as const;
    const chipShape = { height: size, borderRadius: size / 2 };

    return (
        <View style={styles.row} accessibilityRole={rowRole[role]}>
            {days.map(day => {
                const isSelected = chosen.includes(day.value);
                return (
                    <TouchableOpacity
                        key={day.value}
                        style={[styles.chip, chipShape, isSelected ? styles.chipSelected : null, day.disabled ? styles.chipDisabled : null]}
                        onPress={() => onSelect(day.value)}
                        disabled={day.disabled}
                        accessibilityLabel={day.accessibilityLabel}
                        accessibilityRole={role}
                        accessibilityState={{ ...(role === 'checkbox' ? { checked: isSelected } : { selected: isSelected }), ...(day.disabled ? { disabled: true } : {}) }}
                        testID={day.testID}
                    >
                        <Text style={[styles.name, isSelected ? styles.nameSelected : null]}>{day.label}</Text>
                        {day.marked ? <View style={[styles.dot, isSelected ? styles.dotSelected : null]} /> : null}
                    </TouchableOpacity>
                );
            })}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: {
        flexDirection: 'row',
        gap: 6,
    },
    chip: {
        flex: 1,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.edge,
        alignItems: 'center',
        justifyContent: 'center',
    },
    chipSelected: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    chipDisabled: {
        opacity: 0.35,
    },
    name: {
        fontFamily: FONT_FAMILY.body800,
        fontSize: 14,
        color: colors.textSecondary,
    },
    nameSelected: {
        color: colors.onPrimary,
    },
    dot: {
        width: DOT_SIZE,
        height: DOT_SIZE,
        borderRadius: DOT_SIZE / 2,
        marginTop: 2,
        backgroundColor: colors.primary,
    },
    dotSelected: {
        backgroundColor: colors.onPrimary,
    },
});

export default DayChips;
