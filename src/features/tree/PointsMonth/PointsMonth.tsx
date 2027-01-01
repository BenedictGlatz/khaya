/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ISODate } from '@core/storage/types';
import { MAX_POINTS_PER_DAY, cmFromPoints, formatMetres } from '@core/tree';
import { addDays, daysInMonth, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import Card from '@shared/Card';
import { ChevronRightIcon } from '@shared/icons';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { MIN_TOUCH_TARGET } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import { usePointsWords } from '../PointsScreen/usePointsWords';

const CHART_HEIGHT = 132;
const LINES = [MAX_POINTS_PER_DAY, MAX_POINTS_PER_DAY / 2, 0];
// A number under every seventh day, so that a weekday stands out without a text for each.
const DAYS_BETWEEN_NUMBERS = 7;
const SMALLEST_BAR = 4;
const SCALE_WIDTH = 30;

/** Props of {@link PointsMonth}. */
export interface PointsMonthProps {
    /** The first day of the month. */
    month: ISODate;
    today: ISODate;
    pointsOn: (date: ISODate) => number;
    selected: ISODate;
    onSelect: (date: ISODate) => void;
    /** Shows another month; left out where there is none. */
    onPrevious?: () => void;
    onNext?: () => void;
}

/**
 * The points of a month, a bar for each day (#563). A day without points has no bar, and nothing more is said about it.
 * @param props - Component props, see {@link PointsMonthProps}
 * @returns The card
 */
const PointsMonth = ({ month, today, pointsOn, selected, onSelect, onPrevious, onNext }: PointsMonthProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const words = usePointsWords();
    const first = fromLocalISODate(month);
    const dates = Array.from({ length: daysInMonth(first.getFullYear(), first.getMonth()) }, (_unused, index) => toLocalISODate(addDays(first, index)));
    const sum = dates.reduce((total, date) => total + pointsOn(date), 0);

    const arrow = (isBack: boolean, onPress: (() => void) | undefined): ReactElement => (
        <Pressable
            onPress={onPress} disabled={!onPress} style={[styles.arrow, isBack ? styles.back : null]} accessibilityRole="button"
            accessibilityState={{ disabled: !onPress }} accessibilityLabel={words.t(isBack ? 'previousMonth' : 'nextMonth')}
            testID={isBack ? 'points-previous' : 'points-next'}
        >
            <ChevronRightIcon color={onPress ? colors.text : colors.edge} size={22} strokeWidth={2.6} />
        </Pressable>
    );
    return (
        <Card style={styles.card} testID="points-month">
            <View style={styles.header}>
                {arrow(true, onPrevious)}
                <View style={styles.titles} accessibilityLiveRegion="polite">
                    <Text style={styles.title}>{words.month(month)}</Text>
                    <Text style={styles.sum} testID="points-sum">
                        {words.t('inMonth', { points: words.t('points', { count: sum }).replace(String(sum), sum.toLocaleString(words.language)), metres: formatMetres(cmFromPoints(sum), words.language) })}
                    </Text>
                </View>
                {arrow(false, onNext)}
            </View>
            <View style={styles.chart}>
                {LINES.map(points => (
                    <View key={points} style={[styles.line, { top: CHART_HEIGHT * (1 - points / MAX_POINTS_PER_DAY) }]} pointerEvents="none">
                        <View style={styles.rule} />
                        <Text style={styles.scale}>{points}</Text>
                    </View>
                ))}
                <View style={styles.bars}>
                    {dates.map((date, index) => {
                        const points = pointsOn(date);
                        const isSelected = date === selected;
                        return (
                            <Pressable
                                key={date} style={styles.column} disabled={date > today} onPress={() => onSelect(date)} accessibilityRole="button"
                                accessibilityState={{ selected: isSelected }}
                                accessibilityLabel={words.t('dayPoints', { day: words.day(date), points: words.t('points', { count: points }) })}
                                testID={`points-${date}`}
                            >
                                <View style={styles.space}>
                                    {points > 0 ? (
                                        <View style={[styles.bar, { height: Math.max(SMALLEST_BAR, CHART_HEIGHT * points / MAX_POINTS_PER_DAY) }, isSelected ? null : styles.quiet]} />
                                    ) : null}
                                </View>
                                <View style={[styles.mark, isSelected ? styles.marked : null]} />
                                <View style={styles.numberSpace}>
                                    {index % DAYS_BETWEEN_NUMBERS === 0 ? <Text style={styles.number}>{index + 1}</Text> : null}
                                </View>
                            </Pressable>
                        );
                    })}
                </View>
            </View>
        </Card>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: { gap: 20 },
    header: { flexDirection: 'row', alignItems: 'center' },
    arrow: { width: MIN_TOUCH_TARGET, height: MIN_TOUCH_TARGET, alignItems: 'center', justifyContent: 'center' },
    back: { transform: [{ rotate: '180deg' }] },
    titles: { flex: 1, alignItems: 'center' },
    title: { ...TEXT.cardTitle, color: colors.text },
    sum: { ...TEXT.secondary, color: colors.textSecondary },
    chart: { position: 'relative' },
    line: { position: 'absolute', left: 0, right: 0, height: 0, flexDirection: 'row', alignItems: 'center' },
    rule: { flex: 1, height: 1, backgroundColor: colors.line },
    scale: { ...TEXT.axis, color: colors.textMuted, width: SCALE_WIDTH, textAlign: 'right' },
    bars: { flexDirection: 'row', marginRight: SCALE_WIDTH },
    column: { flex: 1, alignItems: 'center' },
    space: { height: CHART_HEIGHT, width: '100%', justifyContent: 'flex-end', paddingHorizontal: 1 },
    bar: { width: '100%', borderTopLeftRadius: 3, borderTopRightRadius: 3, backgroundColor: colors.primary },
    quiet: { opacity: 0.65 },
    // Under the chosen day, which may have no bar.
    mark: { width: 5, height: 5, borderRadius: 3, marginTop: 5 },
    marked: { backgroundColor: colors.text },
    // Wider than its column, which is narrower than two digits.
    numberSpace: { width: 24, height: 18, alignItems: 'center' },
    number: { ...TEXT.axis, color: colors.textMuted },
});

export default PointsMonth;
