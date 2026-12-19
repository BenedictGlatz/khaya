/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import strings from './ShoppingDayPicker.i18n';
import { FONT_FAMILY } from '@theme/typography';

// The buttons in display order, Monday first; values as `Date.getDay()` numbers them.
const DAYS = [
    { value: 1, key: 'mon' },
    { value: 2, key: 'tue' },
    { value: 3, key: 'wed' },
    { value: 4, key: 'thu' },
    { value: 5, key: 'fri' },
    { value: 6, key: 'sat' },
    { value: 0, key: 'sun' },
] as const;

/** Props of {@link ShoppingDayPicker}. */
export interface ShoppingDayPickerProps {
    /** The selected day, 0 = Sunday … 6 = Saturday. */
    selected: number;
    onSelect: (day: number) => void;
}

/**
 * A row of short weekday buttons to pick the day the user goes shopping,
 * which is also the day the planner week starts on.
 * @param props - Component props, see {@link ShoppingDayPickerProps}
 * @returns The picker
 */
const ShoppingDayPicker = ({ selected, onSelect }: ShoppingDayPickerProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);

    return (
        <View style={styles.container}>
            <Text style={styles.label}>{t('label')}</Text>
            <Text style={styles.hint}>{t('hint')}</Text>
            <View style={styles.days}>
                {DAYS.map(day => {
                    const isSelected = selected === day.value;
                    return (
                        <TouchableOpacity
                            key={day.value}
                            style={[styles.dayButton, isSelected && styles.dayButtonActive]}
                            onPress={() => onSelect(day.value)}
                            accessibilityRole="radio"
                            accessibilityState={{ selected: isSelected }}
                        >
                            <Text style={[styles.dayButtonText, isSelected && styles.dayButtonTextActive]}>{t(day.key)}</Text>
                        </TouchableOpacity>
                    );
                })}
            </View>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: {
        marginBottom: 16,
    },
    label: {
        fontSize: 14,
        fontFamily: FONT_FAMILY.body600,
        color: colors.textSecondary,
        marginBottom: 4,
    },
    hint: {
        fontFamily: FONT_FAMILY.body600,
        fontSize: 12,
        color: colors.textSecondary,
    },
    days: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginTop: 8,
    },
    dayButton: {
        paddingHorizontal: 12,
        paddingVertical: 8,
        backgroundColor: colors.surface,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: colors.surfaceLight,
    },
    dayButtonActive: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    dayButtonText: {
        fontSize: 14,
        color: colors.textSecondary,
        fontFamily: FONT_FAMILY.body600,
    },
    dayButtonTextActive: {
        color: colors.onPrimary,
        fontFamily: FONT_FAMILY.body700,
    },
});

export default ShoppingDayPicker;
