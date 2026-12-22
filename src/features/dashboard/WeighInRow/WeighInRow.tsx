/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import type { WeightEntry, WeightSource } from '@core/storage/types';
import { fromLocalISODate, WEEKDAY_KEYS } from '@core/utils/dates';
import { PencilIcon, TrashIcon } from '@shared/icons';
import { HandIcon, HeartIcon } from '@features/dashboard/DashboardIcons';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import strings from './WeighInRow.i18n';

const BUTTON_HIT_SLOP = { top: 10, bottom: 10, left: 6, right: 6 };

/** Props of {@link WeighInRow}. */
export interface WeighInRowProps {
    entry: WeightEntry;
    /** Draws a thin line above it: every row but a card's first. */
    divided: boolean;
    onEdit: () => void;
    onDelete: () => void;
}

/**
 * The source of a weigh-in, typed in unless it says Apple Health.
 * @param entry - The weigh-in
 * @returns Where it came from
 */
const sourceOf = (entry: WeightEntry): WeightSource => entry.source ?? 'manual';

/**
 * One weigh-in on the weight page (#259): its day, where it came from, the
 * body fat measured that day (#319), the weight, and buttons to correct and delete it.
 * @param props - Component props, see {@link WeighInRowProps}
 * @returns The row
 */
const WeighInRow = ({ entry, divided, onEdit, onDelete }: WeighInRowProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t, language } = useTranslations(strings);
    const day = fromLocalISODate(entry.date);
    const weekday = WEEKDAY_KEYS[day.getDay()] ?? 'mon';
    const dayText = `${t(`common:weekday_${weekday}`)}, ${day.getDate()}.${day.getMonth() + 1}.`;
    const source = sourceOf(entry);

    return (
        <View style={[styles.row, divided && styles.divided]} testID={`weigh-in-${entry.date}`}>
            <View style={styles.dayColumn}>
                <Text style={styles.day}>{dayText}</Text>
                <View style={styles.sourceRow}>
                    {source === 'health' ? <HeartIcon color={colors.errorText} /> : <HandIcon color={colors.textSecondary} />}
                    <Text style={styles.source}>{t(source)}</Text>
                    {entry.bodyFat ? (
                        <Text style={styles.source} testID={`weigh-in-body-fat-${entry.date}`}>
                            {' · '}{t('bodyFat', { percent: entry.bodyFat.percent.toLocaleString(language, { maximumFractionDigits: 1 }) })}
                        </Text>
                    ) : null}
                </View>
            </View>
            <Text style={styles.weight}>
                {entry.weight.toLocaleString(language, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                <Text style={styles.unit}> {t('common:kg')}</Text>
            </Text>
            <TouchableOpacity
                onPress={onEdit}
                hitSlop={BUTTON_HIT_SLOP}
                style={styles.button}
                accessibilityRole="button"
                accessibilityLabel={t('edit', { date: dayText })}
                testID={`weigh-in-edit-${entry.date}`}
            >
                <PencilIcon color={colors.textSecondary} size={20} />
            </TouchableOpacity>
            <TouchableOpacity
                onPress={onDelete}
                hitSlop={BUTTON_HIT_SLOP}
                style={styles.button}
                accessibilityRole="button"
                accessibilityLabel={t('delete', { date: dayText })}
                testID={`weigh-in-delete-${entry.date}`}
            >
                <TrashIcon color={colors.textSecondary} size={20} />
            </TouchableOpacity>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingVertical: 14,
    },
    divided: {
        borderTopWidth: 1,
        borderTopColor: colors.line,
    },
    dayColumn: {
        flex: 1,
        gap: 3,
    },
    day: {
        ...TEXT.listItem,
        color: colors.text,
    },
    sourceRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    source: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
    weight: {
        fontFamily: FONT_FAMILY.display700,
        fontSize: 22,
        color: colors.text,
        marginRight: 8,
    },
    unit: {
        fontFamily: FONT_FAMILY.body700,
        fontSize: 13,
        color: colors.textSecondary,
    },
    button: {
        padding: 8,
    },
});

export default WeighInRow;
