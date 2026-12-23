/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import type { ISODate } from '@core/storage/types';
import { WEEKDAY_KEYS } from '@core/utils/dates';
import { useTranslations } from '@i18n/useTranslations';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import type { PlannerDay } from '@features/diet/plannerWeek';
import common from '@i18n/common.i18n';

/** Props of {@link DayTabs}. */
export interface DayTabsProps {
    week: PlannerDay[];
    selectedIndex: number;
    onSelect: (index: number) => void;
    /** The refeed days (#446), which stand on a faint wash of the accent. */
    refeedDays?: readonly ISODate[];
}

/**
 * One tab per day of the week: weekday and day of the month. Today is
 * marked with a dot, the selected day filled with the accent (#243).
 * @param props - Component props, see {@link DayTabsProps}
 * @returns The rendered tab row
 */
const DayTabs = ({ week, selectedIndex, onSelect, refeedDays = [] }: DayTabsProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(common);
    const styles = createStyles(colors);

    return (
        <View style={styles.row}>
            {week.map((day, index) => {
                const isSelected = index === selectedIndex;
                const weekdayKey = WEEKDAY_KEYS[day.weekday] ?? 'sun';
                return (
                    <TouchableOpacity
                        key={day.date}
                        style={[styles.tab, refeedDays.includes(day.date) ? styles.tabRefeed : null, isSelected ? styles.tabSelected : null]}
                        onPress={isSelected ? () => onSelect(index) : withTapFeedback(() => onSelect(index))}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: isSelected }}
                    >
                        <Text style={[styles.weekday, isSelected ? styles.textSelected : null]}>{t(`common:weekday_${weekdayKey}`)}</Text>
                        <Text style={[styles.dayNumber, day.isToday ? styles.textToday : null, isSelected ? styles.textSelected : null]}>
                            {day.dayNumber}
                        </Text>
                        {/* Today carries a dot, also when another day is chosen. */}
                        <View style={[styles.todayDot, day.isToday ? (isSelected ? styles.todayDotSelected : styles.todayDotShown) : null]} />
                        {isSelected ? null : <HapticTap />}
                    </TouchableOpacity>
                );
            })}
        </View>
    );
};

const TODAY_DOT_SIZE = 5;

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 4,
        backgroundColor: colors.background,
    },
    // Each day a rounded pill; the chosen one filled with the accent.
    tab: {
        flex: 1,
        alignItems: 'center',
        paddingTop: 8,
        paddingBottom: 6,
        gap: 2,
        borderRadius: 22,
    },
    tabRefeed: {
        backgroundColor: colors.primarySoft,
    },
    tabSelected: {
        backgroundColor: colors.primary,
    },
    weekday: {
        ...TEXT.label,
        color: colors.textMuted,
    },
    dayNumber: {
        fontFamily: FONT_FAMILY.display700,
        fontSize: 20,
        lineHeight: 24,
        color: colors.text,
    },
    textSelected: {
        color: colors.onPrimary,
    },
    textToday: {
        color: colors.primaryText,
    },
    todayDot: {
        width: TODAY_DOT_SIZE,
        height: TODAY_DOT_SIZE,
        borderRadius: TODAY_DOT_SIZE / 2,
    },
    todayDotShown: {
        backgroundColor: colors.primary,
    },
    todayDotSelected: {
        backgroundColor: colors.onPrimary,
    },
});

export default DayTabs;
