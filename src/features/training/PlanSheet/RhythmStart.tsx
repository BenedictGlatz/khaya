/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { rhythmAhead, rhythmStart } from '@core/training';
import type { TrainingSplit } from '@core/training';
import type { ISODate } from '@core/storage/types';
import { MONTH_KEYS, addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import DatePickerModal from '@shared/DatePickerModal';
import { WEEKDAYS_FROM_MONDAY } from '@shared/DayChips';
import { CalendarIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { MIN_TOUCH_TARGET, SMALL_EDGE_WIDTH } from '@theme/surfaces';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { STEP_PADDING } from './StepPage';
import strings from './PlanSheet.i18n';

const DAYS_AHEAD = 14;
const DAYS_IN_WEEK = 7;
const DAY_SIZE = 38;
const DOT_SIZE = 6;

/** Props of {@link RhythmStart}. */
export interface RhythmStartProps {
    split: TrainingSplit;
    today: ISODate;
    /** Puts the first day of the rhythm on a date. */
    onStart: (date: ISODate) => void;
}

/**
 * When a rhythm begins, and the two weeks that follow from it: the number of each training day, a dot for a rest.
 * @param props - Component props, see {@link RhythmStartProps}
 * @returns The row with the date and the calendar
 */
const RhythmStart = ({ split, today, onStart }: RhythmStartProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const [isPicking, setIsPicking] = useState(false);
    const start = rhythmStart(split, today);
    // From today on, or from the first day of a rhythm that is still to begin.
    const from = start > today ? start : today;

    const weekdayOf = (date: Date): string => t(`common:weekday_${WEEKDAYS_FROM_MONDAY[(date.getDay() + DAYS_IN_WEEK - 1) % DAYS_IN_WEEK]?.key ?? 'mon'}`);
    const nameOf = (date: Date): string => t('date', { weekday: weekdayOf(date), day: date.getDate(), month: t(`common:month_${MONTH_KEYS[date.getMonth()] ?? 'jan'}`) });
    const startName = start === today ? t('today') : nameOf(fromLocalISODate(start));
    const dates = Array.from({ length: DAYS_AHEAD }, (_, ahead) => addDays(fromLocalISODate(from), ahead));
    const numbers = rhythmAhead(split, from, DAYS_AHEAD);

    const renderDay = (date: Date, index: number): ReactElement => {
        const number = numbers[index] ?? null;
        const isToday = toLocalISODate(date) === today;
        return (
            <View key={index} style={styles.cell} accessible accessibilityLabel={`${nameOf(date)}: ${number === null ? t('rest') : t('dayNumber', { number })}`} testID={`rhythm-ahead-${index + 1}`}>
                {number === null
                    ? <View style={[styles.dot, isToday ? styles.filled : null]} />
                    : <View style={[styles.day, isToday ? styles.filled : null]}><Text style={[styles.number, isToday ? styles.numberToday : null]}>{number}</Text></View>}
            </View>
        );
    };
    return (
        <View style={styles.start}>
            <View style={styles.row}>
                <Text style={styles.title}>{t('startFrom')}</Text>
                <Pressable style={styles.date} onPress={() => setIsPicking(true)} accessibilityRole="button" accessibilityLabel={`${t('startFrom')}: ${startName}`} testID="rhythm-start">
                    <CalendarIcon color={colors.text} size={18} strokeWidth={2.2} />
                    <Text style={styles.dateText}>{startName}</Text>
                </Pressable>
            </View>
            <View style={styles.week} aria-hidden>
                {dates.slice(0, DAYS_IN_WEEK).map((date, index) => <Text key={index} style={styles.weekday}>{weekdayOf(date)}</Text>)}
            </View>
            {[0, DAYS_IN_WEEK].map(first => (
                <View key={first} style={styles.week}>{dates.slice(first, first + DAYS_IN_WEEK).map((date, index) => renderDay(date, first + index))}</View>
            ))}
            <DatePickerModal
                visible={isPicking}
                title={t('startFrom')}
                selectedDate={fromLocalISODate(start)}
                onConfirm={date => {
                    setIsPicking(false);
                    onStart(toLocalISODate(date));
                }}
                onClose={() => setIsPicking(false)}
            />
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    start: { marginTop: 14, marginHorizontal: STEP_PADDING, paddingTop: 12, borderTopWidth: 1.5, borderTopColor: colors.line, gap: 4 },
    row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 2 },
    title: { ...TEXT.listItem, color: colors.text },
    date: {
        height: MIN_TOUCH_TARGET, borderRadius: MIN_TOUCH_TARGET / 2, borderWidth: SMALL_EDGE_WIDTH, borderColor: colors.edge, backgroundColor: colors.surfaceLight,
        flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16,
    },
    dateText: { ...TEXT.button, color: colors.text },
    week: { flexDirection: 'row' },
    weekday: { ...TEXT.label, flex: 1, textAlign: 'center', color: colors.textMuted },
    cell: { flex: 1, height: DAY_SIZE, alignItems: 'center', justifyContent: 'center' },
    day: { width: DAY_SIZE, height: DAY_SIZE, borderRadius: DAY_SIZE / 2, alignItems: 'center', justifyContent: 'center' },
    dot: { width: DOT_SIZE, height: DOT_SIZE, borderRadius: DOT_SIZE / 2, backgroundColor: colors.edge },
    filled: { backgroundColor: colors.primary },
    number: { fontFamily: FONT_FAMILY.display600, fontSize: 18, color: colors.text },
    numberToday: { color: colors.onPrimary },
});

export default RhythmStart;
