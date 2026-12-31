/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ISODate } from '@core/storage/types';
import { WEEKDAY_KEYS, fromLocalISODate } from '@core/utils/dates';
import { stepsProgress } from '@core/utils/steps';
import StepsSheet from '@features/dashboard/StepsSheet';
import { useSteps } from '@features/dashboard/useSteps';
import Button from '@shared/Button';
import Card from '@shared/Card';
import CheckCircle from '@shared/CheckCircle';
import { useAssumption } from '@features/dashboard/useAssumption';
import ProgressBar from '@shared/ProgressBar';
import SectionHeader from '@shared/SectionHeader';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import strings from './StepsCard.i18n';

const BAR_HEIGHT = 44;
const BAR_WIDTH = 14;

/** Props of {@link StepsCard}. */
export interface StepsCardProps {
    today: ISODate;
    /** The goal counts as reached while nothing is known of today (#565). */
    isPassive?: boolean;
    /** Opens the settings with the goal. */
    onOpenSettings: () => void;
}

/**
 * Start's optional steps card (#542): today's steps, the cycling beside them, and what is missing to the goal as steps or
 * as easy cycling. Below, the last seven days; a tap on one opens it to enter its steps.
 * @param props - Component props, see {@link StepsCardProps}
 * @returns The card
 */
const StepsCard = ({ today, isPassive = false, onOpenSettings }: StepsCardProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t, language } = useTranslations(strings);
    const steps = useSteps(today);
    const [isOpen, setIsOpen] = useState(false);
    const [openDate, setOpenDate] = useState(today);
    const openDay = (date: ISODate): void => {
        setOpenDate(date);
        setIsOpen(true);
    };
    const number = (value: number): string => value.toLocaleString(language);
    const day = steps.dayOf(today);
    const assumption = useAssumption(today, 'steps');
    // What was measured or entered always wins over the assumption.
    const isUnknown = isPassive && day.steps === 0 && day.cyclingMinutes === 0;
    const isAssumed = isUnknown && assumption.holds;
    const progress = stepsProgress(isAssumed ? { steps: steps.goal, cyclingMinutes: 0 } : day, steps.goal);
    const missing = progress.isReached ? t('reached') : t('missing', { steps: number(progress.missingSteps), minutes: progress.missingMinutes });

    const renderDay = (date: ISODate): ReactElement => {
        const ofDay = steps.dayOf(date);
        const { walked, cycled } = stepsProgress(ofDay, steps.goal);
        const weekday = WEEKDAY_KEYS[fromLocalISODate(date).getDay()] ?? 'mon';
        return (
            <Pressable
                key={date}
                style={styles.day}
                onPress={() => openDay(date)}
                accessibilityRole="button"
                accessibilityLabel={t('day', { day: t(`common:weekdayLong_${weekday}`), steps: number(ofDay.steps), minutes: ofDay.cyclingMinutes })}
                testID={`steps-day-${date}`}
            >
                <View style={styles.bar}>
                    <View style={[styles.cycled, { height: `${cycled * 100}%` }]} />
                    <View style={[styles.walked, { height: `${walked * 100}%` }]} />
                </View>
                <Text style={[styles.weekday, date === today ? styles.weekdayToday : null]}>{t(`common:weekday_${weekday}`)}</Text>
            </Pressable>
        );
    };

    return (
        <View testID="steps-card">
            <SectionHeader title={t('title')} actionLabel={t('settings')} onAction={onOpenSettings} actionTestID="steps-settings" />
            <Card style={styles.card}>
                <View style={styles.figures}>
                    <Text style={styles.steps} testID="steps-today">{number(isAssumed ? steps.goal : day.steps)}</Text>
                    <Text style={styles.goal}>{t('ofGoal', { goal: number(steps.goal) })}</Text>
                    {day.cyclingMinutes > 0 ? <Text style={styles.cycling} testID="steps-cycled">{t('cycled', { minutes: day.cyclingMinutes })}</Text> : null}
                    {isUnknown ? (
                        <View style={styles.tick}>
                            <CheckCircle checked={assumption.holds} onToggle={assumption.toggle} label={t('walked')} isAssumed quiet testID="steps-tick" />
                        </View>
                    ) : null}
                </View>
                <ProgressBar progress={progress.walked} also={progress.cycled} size="thick" testID="steps-bar" />
                <Text style={[styles.missing, progress.isReached && !isUnknown ? styles.reached : null]} testID="steps-missing">
                    {isUnknown ? t(assumption.holds ? 'common:byItself' : 'common:notToday') : missing}
                </Text>
                <View style={styles.week}>{steps.dates.map(renderDay)}</View>
                <Button title={t('enter')} onPress={() => openDay(today)} variant="secondary" compact testID="steps-enter" />
            </Card>
            <StepsSheet visible={isOpen} initialDate={openDate} steps={steps} onClose={() => setIsOpen(false)} />
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: {
        gap: 12,
    },
    figures: {
        flexDirection: 'row',
        alignItems: 'baseline',
        flexWrap: 'wrap',
        columnGap: 8,
    },
    steps: {
        fontFamily: FONT_FAMILY.display700,
        fontSize: 32,
        color: colors.text,
    },
    goal: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    cycling: {
        ...TEXT.link,
        marginLeft: 'auto',
        color: colors.textSecondary,
    },
    tick: {
        alignSelf: 'center',
        marginLeft: 'auto',
    },
    missing: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    reached: {
        color: colors.primaryText,
    },
    week: {
        flexDirection: 'row',
    },
    day: {
        flex: 1,
        alignItems: 'center',
        gap: 6,
        paddingVertical: 4,
    },
    // As high as the goal; walked at the bottom, cycled on top of it.
    bar: {
        height: BAR_HEIGHT,
        width: BAR_WIDTH,
        borderRadius: BAR_WIDTH / 2,
        overflow: 'hidden',
        justifyContent: 'flex-end',
        backgroundColor: colors.track,
    },
    walked: {
        backgroundColor: colors.primary,
    },
    cycled: {
        backgroundColor: colors.primary,
        opacity: 0.5,
    },
    weekday: {
        ...TEXT.label,
        color: colors.textMuted,
    },
    weekdayToday: {
        color: colors.primaryText,
    },
});

export default StepsCard;
