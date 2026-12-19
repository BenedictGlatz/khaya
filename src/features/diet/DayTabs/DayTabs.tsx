/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { WEEKDAY_KEYS } from '@core/utils/dates';
import { useTranslations } from '@i18n/useTranslations';
import type { PlannerDay } from '@features/diet/plannerWeek';
import common from '@i18n/common.i18n';

/** Props of {@link DayTabs}. */
export interface DayTabsProps {
    week: PlannerDay[];
    selectedIndex: number;
    onSelect: (index: number) => void;
}

/**
 * One tab per day of the week: weekday and day of the month. Today is
 * underlined, the selected day outlined.
 * @param props - Component props, see {@link DayTabsProps}
 * @returns The rendered tab row
 */
const DayTabs = ({ week, selectedIndex, onSelect }: DayTabsProps): ReactElement => {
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
                        style={[styles.tab, isSelected ? styles.tabSelected : null, day.isToday && !isSelected ? styles.tabToday : null]}
                        onPress={() => onSelect(index)}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: isSelected }}
                    >
                        <Text style={[styles.weekday, isSelected ? styles.textSelected : null]}>{t(`common:weekday_${weekdayKey}`)}</Text>
                        <Text style={[styles.dayNumber, isSelected ? styles.textSelected : null, day.isToday ? styles.textToday : null]}>
                            {day.dayNumber}
                        </Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: {
        flexDirection: 'row',
        paddingHorizontal: 12,
        paddingVertical: 8,
        justifyContent: 'space-between',
        backgroundColor: colors.background,
    },
    tab: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: 8,
        marginHorizontal: 2,
        borderRadius: 12,
    },
    tabSelected: {
        borderWidth: 1,
        borderColor: colors.primary,
        backgroundColor: colors.surface,
    },
    tabToday: {
        borderBottomWidth: 2,
        borderBottomColor: colors.primary,
    },
    weekday: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 4,
        color: colors.textSecondary,
    },
    dayNumber: {
        fontSize: 20,
        fontWeight: 'bold',
        color: colors.textSecondary,
    },
    textSelected: {
        color: colors.text,
    },
    textToday: {
        color: colors.primaryText,
    },
});

export default DayTabs;
