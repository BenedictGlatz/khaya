/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { DEFAULT_STEPS_GOAL, STEPS_GOAL_LIMITS } from '@core/constants';
import { loadStepsGoal, saveStepsGoal } from '@core/storage';
import { normalizeStepsGoal } from '@core/utils/steps';
import SettingHint from '@shared/SettingHint';
import Stepper from '@shared/Stepper';
import StudyNote from '@shared/StudyNote';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import strings from './StepsCardSettings.i18n';

/**
 * The steps card's own settings (#542): the daily goal, and what studies say about steps and cycling. A change is saved at once.
 * @returns The rows
 */
const StepsCardSettings = (): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t, language } = useTranslations(strings);
    const [goal, setGoal] = useState(DEFAULT_STEPS_GOAL);
    useEffect(() => {
        let active = true;
        void loadStepsGoal().then(stored => {
            if (active) setGoal(stored);
        });
        return () => { active = false; };
    }, []);
    const change = (by: number): void => {
        const next = normalizeStepsGoal(goal + by);
        setGoal(next);
        void saveStepsGoal(next);
    };

    return (
        <View style={styles.rows}>
            <View style={styles.row}>
                <Text style={styles.label}>{t('goal')}</Text>
                <Stepper
                    value={goal.toLocaleString(language)}
                    onDecrease={() => change(-STEPS_GOAL_LIMITS.step)}
                    onIncrease={() => change(STEPS_GOAL_LIMITS.step)}
                    decreaseLabel={t('less')}
                    increaseLabel={t('more')}
                    canDecrease={goal > STEPS_GOAL_LIMITS.min}
                    canIncrease={goal < STEPS_GOAL_LIMITS.max}
                    testID="steps-goal"
                />
            </View>
            <SettingHint style={styles.hint}>{t('hint')}</SettingHint>
            <StudyNote topic="steps" />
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

export default StepsCardSettings;
