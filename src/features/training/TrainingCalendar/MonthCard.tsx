/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { countUnits, monthDates, weekDates } from '@core/training';
import type { CalendarDay } from '@core/training';
import type { ISODate } from '@core/storage/types';
import Card from '@shared/Card';
import { ChevronRightIcon } from '@shared/icons';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { MIN_TOUCH_TARGET } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import DayMark from './DayMark';
import { useCalendarWords } from './useCalendarWords';

const DAY_HEIGHT = 48;

/** Props of {@link MonthCard}. */
export interface MonthCardProps {
    /** Any date of the month shown. */
    month: ISODate;
    /** The weekday weeks start on, 0 = Sunday, as set in the app. */
    weekStartDay: number;
    today: ISODate;
    /** How a day went, see `calendarDay`. */
    dayOf: (date: ISODate) => CalendarDay;
    selected: ISODate | null;
    onSelect: (date: ISODate) => void;
    /** Shows another month; left out where there is none to show, before the first training and after this month. */
    onPrevious?: () => void;
    onNext?: () => void;
}

/**
 * A month of the training calendar.
 * @param props - Component props, see {@link MonthCardProps}
 * @returns The card
 */
const MonthCard = ({ month, weekStartDay, today, dayOf, selected, onSelect, onPrevious, onNext }: MonthCardProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const words = useCalendarWords();
    const { blanks, dates } = monthDates(month, weekStartDay);
    const days = dates.map(dayOf);
    const { done, planned } = countUnits(days, today);

    const arrow = (isBack: boolean, onPress: (() => void) | undefined): ReactElement => (
        <Pressable
            onPress={onPress}
            disabled={!onPress}
            style={[styles.arrow, isBack ? styles.back : null]}
            accessibilityRole="button"
            accessibilityState={{ disabled: !onPress }}
            accessibilityLabel={words.t(isBack ? 'previousMonth' : 'nextMonth')}
            testID={isBack ? 'calendar-previous' : 'calendar-next'}
        >
            <ChevronRightIcon color={onPress ? colors.text : colors.edge} size={22} strokeWidth={2.6} />
        </Pressable>
    );
    return (
        <Card style={styles.card} testID="training-month">
            <View style={styles.header}>
                {arrow(true, onPrevious)}
                <View style={styles.titles} accessibilityLiveRegion="polite">
                    <Text style={styles.title}>{words.month(month)}</Text>
                    {planned > 0 ? <Text style={styles.units}>{words.t('units', { done, planned })}</Text> : null}
                </View>
                {arrow(false, onNext)}
            </View>
            <View style={styles.grid}>
                {weekDates(month, weekStartDay).map(date => <Text key={date} style={[styles.cell, styles.weekday]}>{words.shortWeekday(date)}</Text>)}
                {Array.from({ length: blanks }, (_, index) => <View key={`blank ${index}`} style={styles.cell} />)}
                {days.map(day => (
                    <Pressable
                        key={day.date}
                        style={[styles.cell, styles.day]}
                        onPress={() => onSelect(day.date)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: day.date === selected }}
                        accessibilityLabel={words.status(day)}
                        testID={`calendar-${day.date}`}
                    >
                        <DayMark status={day.status} number={day.number} isToday={day.isToday} isSelected={day.date === selected} />
                    </Pressable>
                ))}
            </View>
        </Card>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 14, gap: 12 },
    header: { flexDirection: 'row', alignItems: 'center' },
    arrow: { width: MIN_TOUCH_TARGET, height: MIN_TOUCH_TARGET, alignItems: 'center', justifyContent: 'center' },
    back: { transform: [{ scaleX: -1 }] },
    titles: { flex: 1, alignItems: 'center', minHeight: 43, justifyContent: 'center' },
    title: { ...TEXT.section, fontSize: 20, lineHeight: 24, color: colors.text },
    units: { ...TEXT.secondary, color: colors.textSecondary },
    grid: { flexDirection: 'row', flexWrap: 'wrap' },
    cell: { width: `${100 / 7}%` },
    weekday: { ...TEXT.label, fontFamily: TEXT.link.fontFamily, textAlign: 'center', color: colors.textMuted, marginBottom: 4 },
    day: { height: DAY_HEIGHT, alignItems: 'center', justifyContent: 'center' },
});

export default MonthCard;
