/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import { createSettingsStyles } from '@features/settings/settingsStyles';
import strings from './WeekStartPicker.i18n';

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

/** Props of {@link WeekStartPicker}. */
export interface WeekStartPickerProps {
    /** The selected day, 0 = Sunday … 6 = Saturday. */
    value: number;
    onChange: (day: number) => void;
}

/**
 * Seven day buttons choosing the first day of the planner week.
 * @param props - Component props, see {@link WeekStartPickerProps}
 * @returns The rendered picker card
 */
const WeekStartPicker = ({ value, onChange }: WeekStartPickerProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const shared = createSettingsStyles(colors, isDarkMode);
    const styles = createStyles(colors);

    return (
        <View style={shared.settingItem}>
            <View style={styles.content}>
                <Text style={shared.settingLabel}>{t('label')}</Text>
                <Text style={shared.settingDescription}>{t('description')}</Text>
                <View style={styles.dayRow}>
                    {DAYS.map(day => {
                        const isSelected = value === day.value;
                        return (
                            <TouchableOpacity
                                key={day.value}
                                onPress={() => onChange(day.value)}
                                style={[styles.dayButton, isSelected ? styles.dayButtonSelected : null]}
                                accessibilityRole="button"
                                accessibilityState={{ selected: isSelected }}
                            >
                                <Text style={[styles.dayText, isSelected ? styles.dayTextSelected : null]}>
                                    {t(day.key)}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>
            </View>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    content: {
        flex: 1,
    },
    dayRow: {
        flexDirection: 'row',
        marginTop: 12,
        justifyContent: 'space-between',
    },
    dayButton: {
        paddingVertical: 8,
        paddingHorizontal: 10,
        borderRadius: 14,
        backgroundColor: colors.surfaceLight,
    },
    dayButtonSelected: {
        backgroundColor: colors.primary,
    },
    dayText: {
        ...TEXT.label,
        fontFamily: FONT_FAMILY.body600,
        color: colors.textSecondary,
    },
    dayTextSelected: {
        fontFamily: FONT_FAMILY.body800,
        color: colors.onPrimary,
    },
});

export default WeekStartPicker;
