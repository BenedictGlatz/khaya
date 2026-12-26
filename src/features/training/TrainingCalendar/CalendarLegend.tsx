/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import DayMark, { LEGEND_MARK_SIZE } from './DayMark';
import { useCalendarWords } from './useCalendarWords';

const EXPLAINED = ['full', 'part', 'rest', 'missed'] as const;

/**
 * What the circles of the training calendar mean.
 * @returns Four marks with their meaning, in two columns
 */
const CalendarLegend = (): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useCalendarWords();
    return (
        <View style={styles.legend}>
            {EXPLAINED.map(status => (
                <View key={status} style={styles.entry}>
                    <DayMark status={status} size={LEGEND_MARK_SIZE} />
                    <Text style={styles.text}>{t(status)}</Text>
                </View>
            ))}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    legend: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 10, paddingHorizontal: 6 },
    entry: { width: '50%', flexDirection: 'row', alignItems: 'center', gap: 9 },
    text: { ...TEXT.secondary, fontSize: 15, color: colors.textSecondary },
});

export default CalendarLegend;
