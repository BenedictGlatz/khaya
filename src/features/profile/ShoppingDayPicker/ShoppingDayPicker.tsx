/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import { WEEKDAYS } from '../profileForm';
import type { Weekday } from '../profileForm';
import strings from './ShoppingDayPicker.i18n';

/** Props of {@link ShoppingDayPicker}. */
export interface ShoppingDayPickerProps {
    selected: Weekday;
    onSelect: (day: Weekday) => void;
}

/**
 * A row of short weekday buttons to pick the day the user goes shopping.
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
            <View style={styles.days}>
                {WEEKDAYS.map(day => {
                    const isSelected = selected === day;
                    return (
                        <TouchableOpacity
                            key={day}
                            style={[styles.dayButton, isSelected && styles.dayButtonActive]}
                            onPress={() => onSelect(day)}
                            accessibilityRole="radio"
                            accessibilityState={{ selected: isSelected }}
                        >
                            <Text style={[styles.dayButtonText, isSelected && styles.dayButtonTextActive]}>{t(day)}</Text>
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
        fontWeight: '500',
        color: colors.textSecondary,
        marginBottom: 8,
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
        fontWeight: '500',
    },
    dayButtonTextActive: {
        color: colors.background,
        fontWeight: '600',
    },
});

export default ShoppingDayPicker;
