/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@theme/ThemeContext';

const DAYS_PER_WEEK = 7;
// Seven columns across a full-width grid.
const DAY_CELL_WIDTH = '14.28%';

/**
 * Build the cells for one month grid: leading blanks so the first day lands under
 * the correct weekday label, then one entry per day of the month.
 * @param {number} year - Full year of the month being shown
 * @param {number} month - Zero-based month index
 * @param {number} weekStartDay - Weekday the grid starts on (0=Sunday … 6=Saturday)
 * @param {string} selectedDate - Currently selected date as 'YYYY-MM-DD'
 * @param {string} todayDate - Today's date as 'YYYY-MM-DD'
 * @returns {Array<object>} Cell descriptors, blanks carrying a null day
 */
const buildCalendarDays = (year, month, weekStartDay, selectedDate, todayDate) => {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayOfMonth = new Date(year, month, 1).getDay();

    // Shift the first day so the grid lines up with the user's chosen start weekday.
    let startOffset = firstDayOfMonth - weekStartDay;
    if (startOffset < 0) startOffset += DAYS_PER_WEEK;

    const cells = [];
    for (let i = 0; i < startOffset; i++) {
        cells.push({ day: null, key: `empty-${i}` });
    }
    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        cells.push({
            day,
            dateStr,
            isToday: dateStr === todayDate,
            isSelected: dateStr === selectedDate,
            key: `day-${day}`,
        });
    }
    return cells;
};

/**
 * Month grid with previous/next navigation, used by the meal planner's date picker.
 * @param {object} props - Component props
 * @param {number} props.initialMonth - Zero-based month to open on
 * @param {number} props.initialYear - Full year to open on
 * @param {number} props.weekStartDay - Weekday the grid starts on (0=Sunday … 6=Saturday)
 * @param {string} props.selectedDate - Currently selected date as 'YYYY-MM-DD'
 * @param {string} props.todayDate - Today's date as 'YYYY-MM-DD'
 * @param {Function} props.onSelectDate - Called with the chosen 'YYYY-MM-DD' string
 * @returns {React.ReactElement} Rendered month calendar
 */
const MonthCalendar = ({
    initialMonth,
    initialYear,
    weekStartDay,
    selectedDate,
    todayDate,
    onSelectDate,
}) => {
    const { colors } = useTheme();
    const { t } = useTranslation();
    const styles = createStyles(colors);

    const [month, setMonth] = useState(initialMonth);
    const [year, setYear] = useState(initialYear);

    const goToPreviousMonth = () => {
        if (month === 0) {
            setMonth(11);
            setYear(year - 1);
        } else {
            setMonth(month - 1);
        }
    };

    const goToNextMonth = () => {
        if (month === 11) {
            setMonth(0);
            setYear(year + 1);
        } else {
            setMonth(month + 1);
        }
    };

    const calendarDays = buildCalendarDays(year, month, weekStartDay, selectedDate, todayDate);

    return (
        <View>
            <View style={styles.header}>
                <TouchableOpacity onPress={goToPreviousMonth} style={styles.arrow}>
                    <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                        <Path d="M15 18L9 12L15 6" stroke={colors.text} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                </TouchableOpacity>
                <Text style={styles.monthText}>
                    {t(`diet.monthNames.${month}`)} {year}
                </Text>
                <TouchableOpacity onPress={goToNextMonth} style={styles.arrow}>
                    <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                        <Path d="M9 18L15 12L9 6" stroke={colors.text} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                </TouchableOpacity>
            </View>

            <View style={styles.dayLabels}>
                {[...Array(DAYS_PER_WEEK)].map((_, i) => {
                    const dayIndex = (weekStartDay + i) % DAYS_PER_WEEK;
                    return (
                        <Text key={i} style={styles.dayLabel}>
                            {t(`diet.dayLabels.${dayIndex}`)}
                        </Text>
                    );
                })}
            </View>

            <View style={styles.grid}>
                {calendarDays.map((item) => (
                    <TouchableOpacity
                        key={item.key}
                        style={[
                            styles.dayCell,
                            item.isSelected && styles.dayCellSelected,
                            item.isToday && !item.isSelected && styles.dayCellToday,
                        ]}
                        onPress={() => item.day && onSelectDate(item.dateStr)}
                        disabled={!item.day}
                    >
                        {item.day && (
                            <Text style={[
                                styles.dayText,
                                item.isSelected && styles.dayTextSelected,
                                item.isToday && !item.isSelected && styles.dayTextToday,
                            ]}>
                                {item.day}
                            </Text>
                        )}
                    </TouchableOpacity>
                ))}
            </View>
        </View>
    );
};

const createStyles = (colors) => StyleSheet.create({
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
        fontSize: 18,
        fontWeight: '600',
        color: colors.text,
    },
    dayLabels: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginBottom: 4,
    },
    dayLabel: {
        width: DAY_CELL_WIDTH,
        textAlign: 'center',
        fontSize: 13,
        fontWeight: '500',
        paddingVertical: 4,
        color: colors.textSecondary,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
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
        borderWidth: 1,
        borderColor: colors.primary,
        borderRadius: 20,
    },
    dayText: {
        fontSize: 16,
        lineHeight: 20,
        color: colors.text,
    },
    dayTextSelected: {
        color: colors.background,
        fontWeight: 'bold',
    },
    dayTextToday: {
        color: colors.primary,
        fontWeight: '600',
    },
});

export default MonthCalendar;
