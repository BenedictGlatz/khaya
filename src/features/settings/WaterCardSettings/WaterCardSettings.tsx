/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { MIN_TOUCH_TARGET } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import { EXTRA_GLASSES_PER_STRENUOUS_HOUR, SAUNA_EXTRA_GLASSES, WATER_GOAL_LIMITS } from '@core/constants';
import { loadBodyWeight, loadSaunaDaysOn, loadSaunaWeekdays, loadWaterActivityOn, loadWaterGoal, saveSaunaDay, saveSaunaDaysOn, saveSaunaWeekdays, saveWaterActivityOn, saveWaterGoal } from '@core/storage';
import { clampWaterGoal, formatLitres, recommendedWaterGlasses } from '@core/utils/water';
import { toLocalISODate } from '@core/utils/dates';
import { toggleWeekday } from '@core/utils/weekdays';
import DayChips, { WEEKDAYS_FROM_MONDAY } from '@shared/DayChips';
import Stepper from '@shared/Stepper';
import strings from './WaterCardSettings.i18n';
import SettingHint from '@shared/SettingHint';
import StudyNote from '@shared/StudyNote';

const WEEKDAY_CHIP_SIZE = 36;

/**
 * The water card's own settings (#368): the daily goal in litres, which follows the amount
 * recommended for the body weight until it is changed and can be set back to it, whether
 * the day's strenuous hours raise it (#421), and whether the
 * card offers sauna days, with the weekdays that are one every week (#399). Each change is saved at once.
 * @returns The rows
 */
const WaterCardSettings = (): ReactElement => {
    const { colors } = useTheme();
    const { t, language } = useTranslations(strings);
    const styles = createStyles(colors);
    // Null while the goal follows the recommendation.
    const [ownGoal, setOwnGoal] = useState<number | null>(null);
    const [recommended, setRecommended] = useState(() => recommendedWaterGlasses(null));
    const [activityOn, setActivityOn] = useState(true);
    const [saunaDaysOn, setSaunaDaysOn] = useState(false);
    const [saunaWeekdays, setSaunaWeekdays] = useState<number[]>([]);

    useEffect(() => {
        let active = true;
        void Promise.all([loadWaterGoal(), loadBodyWeight(), loadSaunaDaysOn(), loadSaunaWeekdays(), loadWaterActivityOn()]).then(([storedGoal, weight, saunaOn, weekdays, countsActivity]) => {
            if (!active) return;
            setOwnGoal(storedGoal);
            setRecommended(recommendedWaterGlasses(weight));
            setSaunaDaysOn(saunaOn);
            setSaunaWeekdays(weekdays);
            setActivityOn(countsActivity);
        });
        return () => { active = false; };
    }, []);

    const goal = ownGoal ?? recommended;
    const litres = (glasses: number): string => formatLitres(glasses, language);
    const changeGoal = (next: number | null): void => {
        setOwnGoal(next);
        void saveWaterGoal(next);
    };
    const changeActivity = (isOn: boolean): void => {
        setActivityOn(isOn);
        void saveWaterActivityOn(isOn);
    };
    const changeSaunaDays = (isOn: boolean): void => {
        setSaunaDaysOn(isOn);
        void saveSaunaDaysOn(isOn);
    };

    const changeSaunaWeekday = (weekday: number): void => {
        const next = toggleWeekday(saunaWeekdays, weekday);
        setSaunaWeekdays(next);
        void saveSaunaWeekdays(next);
        // Today's weekday changed here is the latest word on today: a tick set or taken on the card gives way (#426).
        const now = new Date();
        if (weekday === now.getDay()) void saveSaunaDay(toLocalISODate(now), null);
    };

    return (
        <View style={styles.rows}>
            <View style={[styles.row, styles.goalRow]}>
                <Text style={styles.label}>{t('dailyGoal')}</Text>
                <Stepper
                    value={t('litres', { litres: litres(goal) })}
                    onDecrease={() => changeGoal(clampWaterGoal(goal - 1))}
                    onIncrease={() => changeGoal(clampWaterGoal(goal + 1))}
                    decreaseLabel={t('less')}
                    increaseLabel={t('more')}
                    canDecrease={goal > WATER_GOAL_LIMITS.min}
                    canIncrease={goal < WATER_GOAL_LIMITS.max}
                    testID="water-goal"
                />
            </View>
            {ownGoal === null ? (
                <Text style={styles.hint} testID="water-goal-recommended">{t('recommended')}</Text>
            ) : (
                <TouchableOpacity style={styles.reset} onPress={() => changeGoal(null)} accessibilityRole="button" testID="water-goal-reset">
                    <Text style={styles.resetText}>{t('reset', { litres: litres(recommended) })}</Text>
                </TouchableOpacity>
            )}
            <StudyNote topic="water" />
            <View style={styles.row}>
                <View style={styles.texts}>
                    <Text style={styles.label}>{t('activity')}</Text>
                    <SettingHint style={styles.hint}>{t('activityHint', { litres: litres(EXTRA_GLASSES_PER_STRENUOUS_HOUR) })}</SettingHint>
                </View>
                <Switch
                    value={activityOn}
                    onValueChange={changeActivity}
                    trackColor={{ false: colors.switchTrack, true: colors.primary }}
                    thumbColor={colors.switchThumb}
                    {...{ activeThumbColor: colors.switchThumb }}
                    accessibilityLabel={t('activity')}
                    testID="water-counts-activity"
                />
            </View>
            <View style={styles.row}>
                <View style={styles.texts}>
                    <Text style={styles.label}>{t('saunaDays')}</Text>
                    <SettingHint style={styles.hint}>{t('saunaHint', { litres: litres(SAUNA_EXTRA_GLASSES) })}</SettingHint>
                </View>
                <Switch
                    value={saunaDaysOn}
                    onValueChange={changeSaunaDays}
                    trackColor={{ false: colors.switchTrack, true: colors.primary }}
                    thumbColor={colors.switchThumb}
                    {...{ activeThumbColor: colors.switchThumb }}
                    accessibilityLabel={t('saunaDays')}
                    testID="sauna-days"
                />
            </View>
            <StudyNote topic="sauna" />
            {saunaDaysOn ? (
                <View style={styles.weekdays}>
                    <Text style={styles.label}>{t('everyWeek')}</Text>
                    <DayChips
                        days={WEEKDAYS_FROM_MONDAY.map(day => ({ value: day.value, label: t(`common:weekday_${day.key}`), testID: `sauna-weekday-${day.key}` }))}
                        selected={saunaWeekdays}
                        onSelect={changeSaunaWeekday}
                        role="checkbox"
                        size={WEEKDAY_CHIP_SIZE}
                    />
                    <SettingHint style={styles.hint}>{t('everyWeekHint')}</SettingHint>
                </View>
            ) : null}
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
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
    },
    // On a narrow phone the buttons go under the label.
    goalRow: {
        flexWrap: 'wrap',
    },
    weekdays: {
        gap: 8,
        marginTop: 4,
    },
    texts: {
        flex: 1,
    },
    label: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
    hint: {
        ...TEXT.label,
        color: colors.textMuted,
    },
    reset: {
        minHeight: MIN_TOUCH_TARGET,
        justifyContent: 'center',
    },
    resetText: {
        ...TEXT.link,
        color: colors.primaryText,
    },
});

export default WaterCardSettings;
