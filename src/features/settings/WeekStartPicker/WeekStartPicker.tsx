import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import DayChips, { WEEKDAYS_FROM_MONDAY } from '@shared/DayChips';
import { useTranslations } from '@i18n/useTranslations';
import { createSettingsStyles } from '@features/settings/settingsStyles';
import strings from './WeekStartPicker.i18n';
import SettingHint from '@shared/SettingHint';

/** Props of {@link WeekStartPicker}. */
export interface WeekStartPickerProps {
    /** The selected day, 0 = Sunday … 6 = Saturday. */
    value: number;
    onChange: (day: number) => void;
}

/**
 * The shopping day as a row of a settings card: seven round day chips
 * choosing the first day of the planner week.
 * @param props - Component props, see {@link WeekStartPickerProps}
 * @returns The rendered picker card
 */
const WeekStartPicker = ({ value, onChange }: WeekStartPickerProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const shared = createSettingsStyles(colors, isDarkMode);
    const days = WEEKDAYS_FROM_MONDAY.map(day => ({ value: day.value, label: t(`common:weekday_${day.key}`) }));

    return (
        <View style={shared.cardRow}>
            <Text style={shared.cardRowTitle}>{t('label')}</Text>
            <SettingHint style={shared.cardRowHint}>{t('description')}</SettingHint>
            <View style={styles.dayRow}>
                <DayChips days={days} selected={value} onSelect={onChange} />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    dayRow: {
        marginTop: 12,
    },
});

export default WeekStartPicker;
