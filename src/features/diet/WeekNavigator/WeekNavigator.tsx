/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { MIN_TOUCH_TARGET } from '@theme/surfaces';
import IconButton from '@shared/IconButton';
import { useTranslations } from '@i18n/useTranslations';
import { CalendarIcon, ChevronLeftIcon } from '@features/diet/DietIcons';
import { ChevronRightIcon } from '@shared/icons';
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
            <IconButton onPress={onOpenCalendar} accessibilityLabel={t('openCalendar')} testID="planner-calendar">
                <CalendarIcon color={colors.primaryText} />
            </IconButton>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    arrow: {
        width: MIN_TOUCH_TARGET,
        height: MIN_TOUCH_TARGET,
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: {
        flex: 1,
        alignItems: 'center',
    },
    titleText: {
        ...TEXT.section,
        color: colors.text,
    },
    todayHint: {
        ...TEXT.label,
        fontFamily: FONT_FAMILY.body800,
        color: colors.primaryText,
    },
});

export default WeekNavigator;
