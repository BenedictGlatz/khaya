/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY } from '@theme/typography';
import { MIN_TOUCH_TARGET, SMALL_EDGE_WIDTH } from '@theme/surfaces';
import { WEEKDAY_KEYS } from '@core/utils/dates';
import { useTranslations } from '@i18n/useTranslations';
import type { PlannerDay } from '@features/diet/plannerWeek';
import strings from '@features/diet/CreatePresetPage/CreatePresetPage.i18n';

// The design's chips: as tall as a finger, a dot under the name of a day with dishes.
const CHIP_HEIGHT = 50;
const DOT_SIZE = 5;

/** Props of {@link PresetDayChips}. */
export interface PresetDayChipsProps {
    /** The week the preset is built over: its days in order, which name the chips. */
    week: PlannerDay[];
    /** Position of the chosen day, 0 to 6. */
    selected: number;
    /** Positions of the days that hold dishes already. */
    daysWithDishes: ReadonlySet<number>;
    onSelect: (index: number) => void;
}

/**
 * The seven days of a preset being built (#243), as round chips side by side
 * across the page; the chosen one filled in the accent, and a dot on each day
 * that holds dishes already.
 * @param props - Component props, see {@link PresetDayChipsProps}
 * @returns The row of chips
 */
const PresetDayChips = ({ week, selected, daysWithDishes, onSelect }: PresetDayChipsProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);

    return (
        <View style={styles.row} accessibilityRole="tablist">
            {week.map((day, index) => {
                const isSelected = index === selected;
                const weekdayKey = WEEKDAY_KEYS[day.weekday] ?? 'sun';
                return (
                    <TouchableOpacity
                        key={day.date}
                        style={[styles.chip, isSelected ? styles.chipSelected : null]}
                        onPress={() => onSelect(index)}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: isSelected }}
                        testID={`preset-day-${index}`}
                    >
                        <Text style={[styles.name, isSelected ? styles.nameSelected : null]}>{t(`common:weekday_${weekdayKey}`)}</Text>
                        {daysWithDishes.has(index) ? <View style={[styles.dot, isSelected ? styles.dotSelected : null]} /> : null}
                    </TouchableOpacity>
                );
            })}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: {
        flexDirection: 'row',
        gap: 6,
    },
    chip: {
        flex: 1,
        height: CHIP_HEIGHT,
        minWidth: MIN_TOUCH_TARGET - 8,
        borderRadius: CHIP_HEIGHT / 2,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.edge,
        alignItems: 'center',
        justifyContent: 'center',
    },
    chipSelected: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    name: {
        fontFamily: FONT_FAMILY.body800,
        fontSize: 14,
        color: colors.textSecondary,
    },
    nameSelected: {
        color: colors.onPrimary,
    },
    dot: {
        width: DOT_SIZE,
        height: DOT_SIZE,
        borderRadius: DOT_SIZE / 2,
        marginTop: 2,
        backgroundColor: colors.primary,
    },
    dotSelected: {
        backgroundColor: colors.onPrimary,
    },
});

export default PresetDayChips;
