/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from '@features/diet/DietIcons';
import strings from './WeekNavigator.i18n';

/** Props of {@link WeekNavigator}. */
export interface WeekNavigatorProps {
    /** Month and year of the week shown, e.g. 'December 2026'. */
    title: string;
    /** Whether the week shown is not this week; then a "today" hint appears. */
    isAwayFromToday: boolean;
    onPrevious: () => void;
    onNext: () => void;
    onToday: () => void;
    onOpenCalendar: () => void;
}

/**
 * Arrows to the previous and next week, the month as a button back to today,
 * and a button opening the month calendar.
 * @param props - Component props, see {@link WeekNavigatorProps}
 * @returns The rendered navigation row
 */
const WeekNavigator = ({ title, isAwayFromToday, onPrevious, onNext, onToday, onOpenCalendar }: WeekNavigatorProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);

    return (
        <View style={styles.row}>
            <TouchableOpacity style={styles.arrow} onPress={onPrevious} accessibilityRole="button" accessibilityLabel={t('previousWeek')}>
                <ChevronLeftIcon color={colors.text} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.title} onPress={onToday} accessibilityRole="button">
                <Text style={styles.titleText}>{title}</Text>
                {isAwayFromToday ? <Text testID="week-today-hint" style={styles.todayHint}>{t('today')}</Text> : null}
            </TouchableOpacity>

            <TouchableOpacity style={styles.arrow} onPress={onNext} accessibilityRole="button" accessibilityLabel={t('nextWeek')}>
                <ChevronRightIcon color={colors.text} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.calendarButton} onPress={onOpenCalendar} accessibilityRole="button" accessibilityLabel={t('openCalendar')}>
                <CalendarIcon color={colors.primaryText} />
            </TouchableOpacity>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
    },
    arrow: {
        padding: 8,
    },
    title: {
        flex: 1,
        alignItems: 'center',
    },
    titleText: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.text,
    },
    todayHint: {
        fontSize: 12,
        marginTop: 2,
        color: colors.primaryText,
    },
    calendarButton: {
        padding: 10,
        borderRadius: 10,
        backgroundColor: colors.surface,
    },
});

export default WeekNavigator;
