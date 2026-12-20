/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import type { ISODate } from '@core/storage/types';
import { formatDayMonthYear, fromLocalISODate, WEEKDAY_KEYS } from '@core/utils/dates';
import { CalendarIcon } from '@shared/icons';
import { TEXT } from '@theme/typography';
import { FIELD_RADIUS, SMALL_EDGE_WIDTH } from '@theme/surfaces';
import strings from './WeighInDateField.i18n';

/** Props of {@link WeighInDateField}. */
export interface WeighInDateFieldProps {
    /** The day shown. */
    date: ISODate;
    /** Opens the date picker. */
    onPress: () => void;
    /** What a screen reader announces, already translated. */
    label: string;
    testID?: string;
}

/**
 * The day of a weigh-in as a field, "Friday, 18.12.2026" with a calendar,
 * that opens the date wheels (#243, #259); in the dialog that logs a weight
 * and the sheet that corrects one.
 * @param props - Component props, see {@link WeighInDateFieldProps}
 * @returns The field
 */
const WeighInDateField = ({ date, onPress, label, testID }: WeighInDateFieldProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const day = fromLocalISODate(date);
    const weekday = WEEKDAY_KEYS[day.getDay()] ?? 'mon';

    return (
        <TouchableOpacity style={styles.field} onPress={onPress} accessibilityRole="button" accessibilityLabel={label} testID={testID}>
            <Text style={styles.text}>{t('day', { weekday: t(`common:weekdayLong_${weekday}`), date: formatDayMonthYear(day) })}</Text>
            <CalendarIcon color={colors.text} size={20} />
        </TouchableOpacity>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    field: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 18,
        paddingVertical: 16,
        borderRadius: FIELD_RADIUS,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.edge,
        backgroundColor: colors.surfaceLight,
    },
    text: {
        ...TEXT.listItem,
        color: colors.text,
    },
});

export default WeighInDateField;
