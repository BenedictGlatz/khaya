/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { DAYS_PER_WEEK } from '@core/constants';
import type { ISODate } from '@core/storage/types';
import { MONTH_KEYS, WEEKDAY_KEYS, daysInMonth, toLocalISODate } from '@core/utils/dates';
import { useTranslations } from '@i18n/useTranslations';
import { ChevronLeftIcon, ChevronRightIcon } from '@features/diet/DietIcons';
import strings from './MonthCalendar.i18n';
import { FONT_FAMILY, TEXT } from '@theme/typography';

// Seven columns across a full-width grid.
const DAY_CELL_WIDTH = '14.28%';
const MONTHS_PER_YEAR = 12;

/** One cell of the month grid: a day, or a blank before the 1st. */
interface CalendarCell {
    key: string;
    day: number | null;
    date: ISODate | null;
}

// The cells of one month: leading blanks so the 1st lands under its weekday, then each day.
const buildCalendarCells = (year: number, monthIndex: number, weekStartDay: number): CalendarCell[] => {
    const firstWeekday = new Date(year, monthIndex, 1).getDay();
    const blanks = (firstWeekday - weekStartDay + DAYS_PER_WEEK) % DAYS_PER_WEEK;

    const cells: CalendarCell[] = [];
    for (let index = 0; index < blanks; index += 1) {
        cells.push({ key: `empty-${index}`, day: null, date: null });
    }
    for (let day = 1; day <= daysInMonth(year, monthIndex); day += 1) {
        cells.push({ key: `day-${day}`, day, date: toLocalISODate(new Date(year, monthIndex, day)) });
    }
    return cells;
};

/** Props of {@link MonthCalendar}. */
export interface MonthCalendarProps {
    /** The month to open on, 0 = January. */
    initialMonth: number;
    /** The year to open on. */
    initialYear: number;
    /** The weekday the grid starts on, 0 = Sunday. */
    weekStartDay: number;
    /** The selected date, as 'YYYY-MM-DD'. */
    selectedDate: ISODate;
    /** Today, as 'YYYY-MM-DD'. */
    todayDate: ISODate;
    /** Called with the tapped date, as 'YYYY-MM-DD'. */
    onSelectDate: (date: ISODate) => void;
}

/**
 * A month grid with previous and next arrows, for jumping to a day in the planner.
 * @param props - Component props, see {@link MonthCalendarProps}
 * @returns The rendered calendar
 */
const MonthCalendar = ({ initialMonth, initialYear, weekStartDay, selectedDate, todayDate, onSelectDate }: MonthCalendarProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);

    // Months are counted from year 0, so stepping across a year boundary is plain arithmetic.
    const [monthCount, setMonthCount] = useState(initialYear * MONTHS_PER_YEAR + initialMonth);
    const year = Math.floor(monthCount / MONTHS_PER_YEAR);
    const monthIndex = monthCount % MONTHS_PER_YEAR;
    const monthKey = MONTH_KEYS[monthIndex] ?? 'jan';

    const weekdayLabels: string[] = [];
    for (let column = 0; column < DAYS_PER_WEEK; column += 1) {
        const weekdayKey = WEEKDAY_KEYS[(weekStartDay + column) % DAYS_PER_WEEK] ?? 'sun';
        weekdayLabels.push(t(`common:weekday_${weekdayKey}`));
    }

    return (
        <View>
            <View style={styles.header}>
                <TouchableOpacity
                    onPress={() => setMonthCount(count => count - 1)}
                    style={styles.arrow}
                    accessibilityRole="button"
                    accessibilityLabel={t('previousMonth')}
                >
                    <ChevronLeftIcon color={colors.text} size={20} />
                </TouchableOpacity>
                <Text style={styles.monthText}>{t(`common:monthLong_${monthKey}`)} {year}</Text>
                <TouchableOpacity
                    onPress={() => setMonthCount(count => count + 1)}
                    style={styles.arrow}
                    accessibilityRole="button"
                    accessibilityLabel={t('nextMonth')}
                >
                    <ChevronRightIcon color={colors.text} size={20} />
                </TouchableOpacity>
            </View>

            <View style={styles.row}>
                {weekdayLabels.map((label, column) => (
                    <Text key={column} style={styles.weekdayLabel}>{label}</Text>
                ))}
            </View>

            <View style={styles.row}>
                {buildCalendarCells(year, monthIndex, weekStartDay).map(cell => {
                    const isSelected = cell.date === selectedDate;
                    const isToday = cell.date === todayDate && !isSelected;
                    const { date } = cell;
                    return (
                        <TouchableOpacity
                            key={cell.key}
                            style={[styles.dayCell, isSelected ? styles.dayCellSelected : null, isToday ? styles.dayCellToday : null]}
                            onPress={date ? () => onSelectDate(date) : undefined}
                            disabled={!date}
                            accessibilityState={{ selected: isSelected }}
                        >
                            {cell.day ? (
                                <Text style={[styles.dayText, isSelected ? styles.dayTextSelected : null, isToday ? styles.dayTextToday : null]}>
                                    {cell.day}
                                </Text>
                            ) : null}
                        </TouchableOpacity>
                    );
                })}
            </View>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    arrow: {
        padding: 8,
    },
    monthText: {
        ...TEXT.cardTitle,
        color: colors.text,
    },
    row: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
    weekdayLabel: {
        width: DAY_CELL_WIDTH,
        textAlign: 'center',
        ...TEXT.label,
        paddingVertical: 4,
        marginBottom: 4,
        color: colors.textSecondary,
    },
    dayCell: {
        width: DAY_CELL_WIDTH,
        height: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    dayCellSelected: {
        backgroundColor: colors.primary,
        borderRadius: 20,
    },
    dayCellToday: {
        borderWidth: 2,
        borderColor: colors.primary,
        borderRadius: 20,
    },
    dayText: {
        fontFamily: FONT_FAMILY.body700,
        fontSize: 16,
        lineHeight: 20,
        color: colors.text,
    },
    dayTextSelected: {
        fontFamily: FONT_FAMILY.body800,
        color: colors.onPrimary,
    },
    dayTextToday: {
        fontFamily: FONT_FAMILY.body800,
        color: colors.primaryText,
    },
});

export default MonthCalendar;
