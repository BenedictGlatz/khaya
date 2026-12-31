/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import { USUAL_SAUNA_SESSION } from '@core/constants';
import { loadSaunaWeekdays, loadUsualSauna, saveSaunaDay, saveSaunaWeekdays, saveUsualSauna } from '@core/storage';
import { toLocalISODate } from '@core/utils/dates';
import type { SaunaSession } from '@core/utils/sauna';
import { toggleWeekday } from '@core/utils/weekdays';
import { SaunaSteppers } from '@features/dashboard/SaunaCard';
import DayChips, { WEEKDAYS_FROM_MONDAY } from '@shared/DayChips';
import SettingHint from '@shared/SettingHint';
import StudyNote from '@shared/StudyNote';
import strings from './SaunaCardSettings.i18n';

const WEEKDAY_CHIP_SIZE = 36;

/** Props of {@link SaunaCardSettings}. */
export interface SaunaCardSettingsProps {
    /** Whether the weekly sauna days tick themselves off; an active card has none (#565). */
    isPassive: boolean;
}

/**
 * The sauna card's own settings (#433): the usual session, which a day has until it is changed on
 * the card, and the weekdays that are sauna days every week (#399). Each change is saved at once.
 * @param props - Component props, see {@link SaunaCardSettingsProps}
 * @returns The rows
 */
const SaunaCardSettings = ({ isPassive }: SaunaCardSettingsProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const [usual, setUsual] = useState<SaunaSession>(USUAL_SAUNA_SESSION);
    const [weekdays, setWeekdays] = useState<number[]>([]);

    useEffect(() => {
        let active = true;
        void Promise.all([loadUsualSauna(), loadSaunaWeekdays()]).then(([storedUsual, storedWeekdays]) => {
            if (!active) return;
            setUsual(storedUsual);
            setWeekdays(storedWeekdays);
        });
        return () => { active = false; };
    }, []);

    const changeUsual = (next: SaunaSession): void => {
        setUsual(next);
        void saveUsualSauna(next);
    };
    const changeWeekday = (weekday: number): void => {
        const next = toggleWeekday(weekdays, weekday);
        setWeekdays(next);
        void saveSaunaWeekdays(next);
        // Today's weekday changed here is the latest word on today: a choice made on the card gives way (#426).
        const now = new Date();
        if (weekday === now.getDay()) void saveSaunaDay(toLocalISODate(now), null);
    };

    return (
        <View style={styles.rows}>
            <Text style={styles.label}>{t('usual')}</Text>
            <SaunaSteppers session={usual} onChange={changeUsual} testIDPrefix="usual-sauna" />
            <SettingHint style={styles.hint}>{t('usualHint')}</SettingHint>
            <StudyNote topic="sauna" />
            <StudyNote topic="saunaWater" />
            {isPassive ? (
                <>
                    <Text style={[styles.label, styles.below]}>{t('everyWeek')}</Text>
                    <DayChips
                        days={WEEKDAYS_FROM_MONDAY.map(day => ({ value: day.value, label: t(`common:weekday_${day.key}`), testID: `sauna-weekday-${day.key}` }))}
                        selected={weekdays}
                        onSelect={changeWeekday}
                        role="checkbox"
                        size={WEEKDAY_CHIP_SIZE}
                    />
                    <SettingHint style={styles.hint}>{t('everyWeekHint')}</SettingHint>
                </>
            ) : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    rows: {
        width: '100%',
        gap: 6,
    },
    label: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
    below: {
        marginTop: 6,
    },
    hint: {
        ...TEXT.label,
        color: colors.textMuted,
    },
});

export default SaunaCardSettings;
