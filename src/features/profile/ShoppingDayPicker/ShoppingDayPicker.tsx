/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import Card from '@shared/Card';
import DayChips, { WEEKDAYS_FROM_MONDAY } from '@shared/DayChips';
import SectionHeader from '@shared/SectionHeader';
import strings from './ShoppingDayPicker.i18n';
import { TEXT } from '@theme/typography';

/** Props of {@link ShoppingDayPicker}. */
export interface ShoppingDayPickerProps {
    /** The selected day, 0 = Sunday … 6 = Saturday. */
    selected: number;
    onSelect: (day: number) => void;
}

/**
 * The shopping day in the profile form (#243), which is also the day the
 * planner week starts on: its heading, and a card with a line on what it does
 * and a round chip for each weekday.
 * @param props - Component props, see {@link ShoppingDayPickerProps}
 * @returns The section
 */
const ShoppingDayPicker = ({ selected, onSelect }: ShoppingDayPickerProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const days = WEEKDAYS_FROM_MONDAY.map(day => ({ value: day.value, label: t(`common:weekday_${day.key}`), testID: `shopping-day-${day.value}` }));

    return (
        <View>
            <SectionHeader title={t('label')} />
            <Card style={styles.card}>
                <Text style={styles.hint}>{t('hint')}</Text>
                <DayChips days={days} selected={selected} onSelect={onSelect} />
            </Card>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: {
        gap: 12,
    },
    hint: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
});

export default ShoppingDayPicker;
