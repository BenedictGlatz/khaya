/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import { DEFAULT_CAFFEINE_SETTINGS } from '@core/calculations';
import type { CaffeineSettings } from '@core/calculations';
import { CAFFEINE_HALF_LIFE_LIMITS, CAFFEINE_THRESHOLD_LIMITS } from '@core/constants';
import { loadCaffeineSettings, saveCaffeineSettings } from '@core/storage';
import Stepper from '@shared/Stepper';
import strings from './CaffeineCardSettings.i18n';
import SettingHint from '@shared/SettingHint';
import StudyNote from '@shared/StudyNote';

/**
 * The caffeine card's own settings (#332): the half-life, which varies from
 * person to person, and how much caffeine may be left at bedtime. Each change
 * is saved at once.
 * @returns The rows
 */
const CaffeineCardSettings = (): ReactElement => {
    const { colors } = useTheme();
    const { t, language } = useTranslations(strings);
    const styles = createStyles(colors);
    const [settings, setSettings] = useState<Readonly<CaffeineSettings>>(DEFAULT_CAFFEINE_SETTINGS);

    useEffect(() => {
        let active = true;
        void loadCaffeineSettings().then(stored => {
            if (active) setSettings(stored);
        });
        return () => { active = false; };
    }, []);

    const change = (changes: Partial<CaffeineSettings>): void => {
        const next = { ...settings, ...changes };
        setSettings(next);
        void saveCaffeineSettings(next);
    };
    const { halfLifeHours, thresholdMg } = settings;

    return (
        <View style={styles.rows}>
            <View style={styles.row}>
                <Text style={styles.label}>{t('halfLife')}</Text>
                <Stepper
                    value={halfLifeHours.toLocaleString(language)}
                    unit="h"
                    onDecrease={() => change({ halfLifeHours: halfLifeHours - CAFFEINE_HALF_LIFE_LIMITS.step })}
                    onIncrease={() => change({ halfLifeHours: halfLifeHours + CAFFEINE_HALF_LIFE_LIMITS.step })}
                    decreaseLabel={t('shorter')}
                    increaseLabel={t('longer')}
                    canDecrease={halfLifeHours > CAFFEINE_HALF_LIFE_LIMITS.min}
                    canIncrease={halfLifeHours < CAFFEINE_HALF_LIFE_LIMITS.max}
                    testID="caffeine-half-life"
                />
            </View>
            <SettingHint style={styles.hint}>{t('halfLifeHint')}</SettingHint>
            <StudyNote topic="caffeineHalfLife" />
            <View style={styles.row}>
                <Text style={styles.label}>{t('threshold')}</Text>
                <Stepper
                    value={String(thresholdMg)}
                    unit="mg"
                    onDecrease={() => change({ thresholdMg: thresholdMg - CAFFEINE_THRESHOLD_LIMITS.step })}
                    onIncrease={() => change({ thresholdMg: thresholdMg + CAFFEINE_THRESHOLD_LIMITS.step })}
                    decreaseLabel={t('less')}
                    increaseLabel={t('more')}
                    canDecrease={thresholdMg > CAFFEINE_THRESHOLD_LIMITS.min}
                    canIncrease={thresholdMg < CAFFEINE_THRESHOLD_LIMITS.max}
                    testID="caffeine-threshold"
                />
            </View>
            <SettingHint style={styles.hint}>{t('thresholdHint')}</SettingHint>
            <StudyNote topic="caffeineBedtime" />
            <StudyNote topic="coffeeAndTea" />
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    // In line with the row's texts, past the grip.
    rows: {
        width: '100%',
        paddingLeft: 32,
        gap: 6,
    },
    // On a narrow phone the buttons go under the label.
    row: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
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

export default CaffeineCardSettings;
