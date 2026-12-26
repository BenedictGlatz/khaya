/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { CalendarDay } from '@core/training';
import Card from '@shared/Card';
import { ChevronRightIcon } from '@shared/icons';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import DayMark from './DayMark';
import { useCalendarWords } from './useCalendarWords';

/** Props of {@link WeekCard}. */
export interface WeekCardProps {
    /** The seven days of this week, from the weekday weeks start on. */
    days: readonly CalendarDay[];
    /** Opens the calendar page. */
    onPress: () => void;
}

/**
 * This week of the training calendar, under the tree on the Training tab.
 * @param props - Component props, see {@link WeekCardProps}
 * @returns The card
 */
const WeekCard = ({ days, onPress }: WeekCardProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const words = useCalendarWords();
    return (
        <Card onPress={onPress} style={styles.card} testID="training-week" accessibilityLabel={`${words.t('title')}. ${days.map(words.status).join('. ')}`}>
            <View style={styles.header}>
                <Text style={styles.title}>{words.t('title')}</Text>
                <ChevronRightIcon color={colors.textMuted} size={20} strokeWidth={2.6} />
            </View>
            <View style={styles.week}>
                {days.map(day => (
                    <View key={day.date} style={styles.day}>
                        <Text style={styles.weekday}>{words.shortWeekday(day.date)}</Text>
                        <DayMark status={day.status} number={day.number} isToday={day.isToday} />
                    </View>
                ))}
            </View>
        </Card>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: { paddingHorizontal: 14, paddingTop: 14, paddingBottom: 18, gap: 12 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    title: { ...TEXT.section, fontSize: 20, lineHeight: 24, color: colors.text },
    week: { flexDirection: 'row' },
    day: { flex: 1, alignItems: 'center', gap: 8 },
    weekday: { ...TEXT.label, fontFamily: TEXT.link.fontFamily, color: colors.textMuted },
});

export default WeekCard;
