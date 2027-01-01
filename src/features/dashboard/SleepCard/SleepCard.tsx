/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ISODate } from '@core/storage/types';
import { WEEKDAY_KEYS, fromLocalISODate } from '@core/utils/dates';
import { hoursAndMinutes, nightOf, sleepDeviation, sleepMinutes } from '@core/utils/sleep';
import type { SleepNight } from '@core/utils/sleep';
import SleepSheet from '@features/dashboard/SleepSheet';
import SleepTips from '@features/dashboard/SleepTips';
import { useSleep } from '@features/dashboard/useSleep';
import Button from '@shared/Button';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import strings from './SleepCard.i18n';

const BAR_HEIGHT = 44;
const BAR_WIDTH = 14;

/** Props of {@link SleepCard}. */
export interface SleepCardProps {
    today: ISODate;
    /** Whether a night without times counts as one from the usual bedtime on (#566). */
    isPassive?: boolean;
}

/**
 * Start's optional sleep card (#530): how long last night was and from when to when, the last seven nights as bars, and
 * how regular their times were. A tap on a bar opens that night to enter its times.
 * @param props - Component props, see {@link SleepCardProps}
 * @returns The card
 */
const SleepCard = ({ today, isPassive = false }: SleepCardProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const sleep = useSleep(today, isPassive);
    const [isOpen, setIsOpen] = useState(false);
    const [openDate, setOpenDate] = useState(today);
    const openNight = (date: ISODate): void => {
        setOpenDate(date);
        setIsOpen(true);
    };
    const duration = (night: SleepNight): string => t('duration', hoursAndMinutes(sleepMinutes(night)));
    const lastNight = nightOf(sleep.dayOf(today));
    const nights = sleep.dates.map(date => nightOf(sleep.dayOf(date))).filter(night => night !== null);
    // The longest of the seven fills its bar: the bars compare the nights with each other, not with a goal.
    const longest = Math.max(1, ...nights.map(sleepMinutes));
    const deviation = sleepDeviation(nights);

    const renderNight = (date: ISODate): ReactElement => {
        const night = nightOf(sleep.dayOf(date));
        const weekday = WEEKDAY_KEYS[fromLocalISODate(date).getDay()] ?? 'mon';
        return (
            <Pressable
                key={date}
                style={styles.day}
                onPress={() => openNight(date)}
                accessibilityRole="button"
                accessibilityLabel={t('day', { day: t(`common:weekdayLong_${weekday}`), night: night ? duration(night) : t('noTimes') })}
                testID={`sleep-day-${date}`}
            >
                <View style={styles.bar}>
                    <View style={[styles.slept, { height: `${night ? (sleepMinutes(night) / longest) * 100 : 0}%` }]} />
                </View>
                <Text style={[styles.weekday, date === today ? styles.weekdayToday : null]}>{t(`common:weekday_${weekday}`)}</Text>
            </Pressable>
        );
    };

    return (
        <View testID="sleep-card">
            <SectionHeader title={t('title')} />
            <Card style={styles.card}>
                {lastNight ? (
                    <View style={styles.figures}>
                        <Text style={styles.duration} testID="sleep-duration">{duration(lastNight)}</Text>
                        <Text style={styles.note} testID="sleep-times">{t('times', { asleep: lastNight.asleep, awake: lastNight.awake })}</Text>
                    </View>
                ) : (
                    <Text style={styles.note} testID="sleep-none">
                        {sleep.assumedBedtime ? t('assumed', { time: sleep.assumedBedtime }) : t('none')}
                    </Text>
                )}
                <View style={styles.week}>{sleep.dates.map(renderNight)}</View>
                {deviation !== null ? <Text style={styles.note} testID="sleep-regularity">{t('regularity', { minutes: deviation })}</Text> : null}
                <Button title={t('enter')} onPress={() => openNight(today)} variant="secondary" compact testID="sleep-enter" />
                <SleepTips today={today} />
            </Card>
            <SleepSheet visible={isOpen} initialDate={openDate} sleep={sleep} onClose={() => setIsOpen(false)} />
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
    duration: {
        fontFamily: FONT_FAMILY.display700,
        fontSize: 32,
        color: colors.text,
    },
    note: {
        ...TEXT.secondary,
        color: colors.textSecondary,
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
    bar: {
        height: BAR_HEIGHT,
        width: BAR_WIDTH,
        borderRadius: BAR_WIDTH / 2,
        overflow: 'hidden',
        justifyContent: 'flex-end',
        backgroundColor: colors.track,
    },
    slept: {
        backgroundColor: colors.primary,
    },
    weekday: {
        ...TEXT.label,
        color: colors.textMuted,
    },
    weekdayToday: {
        color: colors.primaryText,
    },
});

export default SleepCard;
