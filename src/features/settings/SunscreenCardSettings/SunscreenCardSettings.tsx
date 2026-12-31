/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { loadSunscreenMonths, saveSunscreenMonths } from '@core/storage';
import { DEFAULT_SUNSCREEN_MONTHS } from '@core/utils/tickCards';
import { useTranslations } from '@i18n/useTranslations';
import DayChips from '@shared/DayChips';
import SettingHint from '@shared/SettingHint';
import StudyNote from '@shared/StudyNote';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import strings from './SunscreenCardSettings.i18n';

// Two rows, so that the names stay readable on a small phone.
const MONTH_ROWS = [
    ['jan', 'feb', 'mar', 'apr', 'may', 'jun'],
    ['jul', 'aug', 'sep', 'oct', 'nov', 'dec'],
] as const;

/**
 * The sunscreen card's own settings (#557): the months it is on Start. A change is saved at once.
 * @returns The rows
 */
const SunscreenCardSettings = (): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const [months, setMonths] = useState<readonly number[]>(DEFAULT_SUNSCREEN_MONTHS);
    useEffect(() => {
        let active = true;
        void loadSunscreenMonths().then(stored => {
            if (active) setMonths(stored);
        });
        return () => { active = false; };
    }, []);
    const toggle = (month: number): void => {
        const next = months.includes(month) ? months.filter(other => other !== month) : [...months, month];
        setMonths(next);
        void saveSunscreenMonths(next);
    };
    return (
        <View style={styles.rows}>
            <Text style={styles.label}>{t('months')}</Text>
            {MONTH_ROWS.map((row, rowIndex) => (
                <DayChips
                    key={row[0]}
                    days={row.map((key, index) => ({ value: rowIndex * row.length + index + 1, label: t(`common:month_${key}`), testID: `sunscreen-month-${key}` }))}
                    selected={months}
                    onSelect={toggle}
                    role="checkbox"
                />
            ))}
            <SettingHint style={styles.hint}>{t('monthsHint')}</SettingHint>
            <StudyNote topic="sunscreen" />
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    rows: {
        width: '100%',
        gap: 8,
    },
    label: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
    hint: {
        ...TEXT.label,
        color: colors.textMuted,
    },
});

export default SunscreenCardSettings;
