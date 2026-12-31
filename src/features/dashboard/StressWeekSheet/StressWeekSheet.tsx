/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { PAGE_PADDING } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import type { ISODate } from '@core/storage/types';
import { WEEKDAY_KEYS, fromLocalISODate } from '@core/utils/dates';
import { stressOn } from '@core/utils/stress';
import type { StressLevel } from '@core/utils/stress';
import BottomSheet from '@shared/BottomSheet';
import SegmentedControl from '@shared/SegmentedControl';
import StressScale from '@features/dashboard/StressScale';
import type { StressWeek } from '@features/dashboard/useStress';
import strings from './StressWeekSheet.i18n';

const WEEKS: readonly StressWeek[] = ['previous', 'current'];

/** Props of {@link StressWeekSheet}. */
export interface StressWeekSheetProps {
    visible: boolean;
    /** The seven days of this week and the one before, from the day the user's weeks start on. */
    weeks: Record<StressWeek, readonly ISODate[]>;
    today: ISODate;
    levels: Partial<Record<ISODate, StressLevel>>;
    /** Days not rated show no level: the card is active, so nothing is assumed (#565). */
    isActive?: boolean;
    /** Sets one level for some days. */
    onChange: (dates: readonly ISODate[], level: StressLevel) => void;
    onClose: () => void;
}

/**
 * The stress of a week (#317): one row for all of its days at once, for a
 * stressful week, and a row per day, from the day the user's weeks start on
 * (#395). Days still to come are not there yet; the week before can be rated afterwards.
 * @param props - Component props, see {@link StressWeekSheetProps}
 * @returns The sheet
 */
const StressWeekSheet = ({ visible, weeks, today, levels, isActive = false, onChange, onClose }: StressWeekSheetProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const [week, setWeek] = useState<StressWeek>('current');
    const days = weeks[week].filter(day => day <= today);

    const levelOn = (day: ISODate): StressLevel | null => (isActive ? levels[day] ?? null : stressOn(levels, day));
    // The week's level shows only while every day has the same one.
    const firstLevel = days[0] ? levelOn(days[0]) : null;
    const weekLevel = days.every(day => levelOn(day) === firstLevel) ? firstLevel : null;

    const dayName = (date: ISODate): string => {
        if (date === today) return t('today');
        const day = fromLocalISODate(date);
        const weekday = WEEKDAY_KEYS[day.getDay()] ?? 'mon';
        return t('day', { weekday: t(`common:weekday_${weekday}`), date: `${day.getDate()}.${day.getMonth() + 1}.` });
    };

    return (
        <BottomSheet visible={visible} onClose={onClose} testID="stress-week-sheet">
            <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
                <Text style={styles.title}>{t('title')}</Text>
                <Text style={styles.hint}>{t('hint')}</Text>
                <SegmentedControl
                    options={WEEKS.map(value => ({ value, label: t(value), testID: `stress-week-${value}` }))}
                    selected={week}
                    onSelect={setWeek}
                    stretch
                />
                <View style={[styles.row, styles.allRow]}>
                    <Text style={styles.allLabel}>{t('allDays')}</Text>
                    <StressScale level={weekLevel} onChange={level => onChange(days, level)} small testID="stress-all" />
                </View>
                {days.map(date => (
                    <View key={date} style={styles.row}>
                        <Text style={styles.dayLabel}>{dayName(date)}</Text>
                        <StressScale
                            level={levelOn(date)}
                            onChange={level => onChange([date], level)}
                            small
                            testID={`stress-day-${date}`}
                        />
                    </View>
                ))}
            </ScrollView>
        </BottomSheet>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    scroll: {
        flexShrink: 1,
    },
    content: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 16,
        paddingBottom: 8,
    },
    title: {
        ...TEXT.section,
        color: colors.text,
    },
    hint: {
        ...TEXT.secondary,
        color: colors.textSecondary,
        marginTop: 6,
        marginBottom: 8,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        paddingVertical: 10,
        borderTopWidth: 1,
        borderTopColor: colors.line,
    },
    allRow: {
        borderTopWidth: 0,
    },
    allLabel: {
        ...TEXT.listItem,
        color: colors.text,
        flex: 1,
    },
    dayLabel: {
        ...TEXT.listItem,
        color: colors.textSecondary,
        flex: 1,
    },
});

export default StressWeekSheet;
