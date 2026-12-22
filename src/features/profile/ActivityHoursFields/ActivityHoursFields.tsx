/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, Switch } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import Card from '@shared/Card';
import Stepper from '@shared/Stepper';
import SectionHeader from '@shared/SectionHeader';
import { ACTIVITY_KEYS, HOURS_PER_DAY, isFullDay, stepActivityHours, totalActivityHours } from '@features/profile/profileForm';
import type { ActivityKey } from '@features/profile/profileForm';
import { assignWeekday, switchActivityWeek } from '@features/profile/activityWeekForm';
import type { ActivityWeekForm } from '@features/profile/activityWeekForm';
import { DAY_TYPES } from '@core/calculations';
import type { DayType } from '@core/calculations';
import DayChips, { WEEKDAYS_FROM_MONDAY } from '@shared/DayChips';
import SegmentedControl from '@shared/SegmentedControl';
import SettingHint from '@shared/SettingHint';
import { TEXT } from '@theme/typography';
import i18n from '@i18n/i18n';
import strings from './ActivityHoursFields.i18n';

const WEEKDAY_CHIP_SIZE = 36;

/** Props of {@link ActivityHoursFields}. */
export interface ActivityHoursFieldsProps {
    /** The six activities' hours as stored in the form. */
    values: Record<ActivityKey, string>;
    onChange: (key: ActivityKey, text: string) => void;
    /** Training and rest days (#401), or null when never set up. */
    week?: ActivityWeekForm | null;
    /** Left out, every day is the same and the switch for it is not shown. */
    onWeekChange?: (week: ActivityWeekForm) => void;
}

/**
 * The hours a typical day splits into, from sleep to strenuous activity (#243):
 * a row each with − and + for an hour less or more, and the total in the
 * heading, green at exactly 24 hours. The energy calculation needs all six. With different weekdays
 * switched on, a normal, a training and a rest day each have hours of their own, and chips say which
 * weekdays are which.
 * @param props - Component props, see {@link ActivityHoursFieldsProps}
 * @returns The section
 */
const ActivityHoursFields = ({ values, onChange, week = null, onWeekChange }: ActivityHoursFieldsProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const [editedType, setEditedType] = useState<DayType>('normal');
    const weekOn = week?.on ? week : null;
    const type = weekOn ? editedType : 'normal';
    const hoursOf = (kind: DayType): Record<ActivityKey, string> => (weekOn && kind !== 'normal' ? weekOn[kind] : values);
    const shown = hoursOf(type);
    const totalHours = totalActivityHours(shown);
    const formatHours = (hours: number): string => hours.toLocaleString(i18n.language, { maximumFractionDigits: 1 });

    const step = (key: ActivityKey, direction: 1 | -1): void => {
        const text = stepActivityHours(shown[key], direction);
        if (weekOn && type !== 'normal') onWeekChange?.({ ...weekOn, [type]: { ...shown, [key]: text } });
        else onChange(key, text);
    };

    // A kind whose hours are no whole day shows them, since it keeps the form from being saved.
    const typeLabel = (kind: DayType): string => {
        const hours = totalActivityHours(hoursOf(kind));
        return isFullDay(hours) ? t(kind) : `${t(kind)} ${formatHours(hours)} h`;
    };

    return (
        <View>
            <SectionHeader title={t('title')}>
                <Text style={[styles.total, isFullDay(totalHours) ? styles.totalValid : styles.totalInvalid]} testID="activity-total">
                    {t('total', { hours: formatHours(totalHours), day: HOURS_PER_DAY })}
                </Text>
            </SectionHeader>
            <Card>
                {onWeekChange ? (
                    <View style={styles.week}>
                        <View style={styles.row}>
                            <View style={styles.weekText}>
                                <Text style={styles.label}>{t('perWeekday')}</Text>
                                <SettingHint style={styles.hint}>{t('perWeekdayHint')}</SettingHint>
                            </View>
                            <Switch
                                value={weekOn !== null}
                                onValueChange={isOn => onWeekChange(switchActivityWeek(week, isOn, values))}
                                trackColor={{ false: colors.switchTrack, true: colors.primary }}
                                thumbColor={colors.switchThumb}
                                {...{ activeThumbColor: colors.switchThumb }}
                                accessibilityLabel={t('perWeekday')}
                                testID="activity-per-weekday"
                            />
                        </View>
                        {weekOn ? (
                            <>
                                <SegmentedControl
                                    options={DAY_TYPES.map(kind => ({ value: kind, label: typeLabel(kind), testID: `activity-type-${kind}` }))}
                                    selected={type}
                                    onSelect={setEditedType}
                                    stretch
                                />
                                <DayChips
                                    days={WEEKDAYS_FROM_MONDAY.map(day => ({ value: day.value, label: t(`common:weekday_${day.key}`), testID: `activity-weekday-${day.key}` }))}
                                    selected={WEEKDAYS_FROM_MONDAY.filter(day => weekOn.days[day.value] === type).map(day => day.value)}
                                    onSelect={weekday => onWeekChange(assignWeekday(weekOn, weekday, type))}
                                    role="checkbox"
                                    size={WEEKDAY_CHIP_SIZE}
                                />
                            </>
                        ) : null}
                    </View>
                ) : null}
                {ACTIVITY_KEYS.map((key, index) => (
                    <View key={key} style={[styles.row, index > 0 || onWeekChange ? styles.divided : null]}>
                        <Text style={styles.label}>{t(key)}</Text>
                        <Stepper
                            value={formatHours(parseFloat(shown[key]) || 0)}
                            unit="h"
                            onDecrease={() => step(key, -1)}
                            onIncrease={() => step(key, 1)}
                            decreaseLabel={t('less', { activity: t(key) })}
                            increaseLabel={t('more', { activity: t(key) })}
                            testID={`activity-${key}`}
                        />
                    </View>
                ))}
            </Card>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    // Pushed to the right of the heading.
    total: {
        ...TEXT.link,
        marginLeft: 'auto',
    },
    totalValid: {
        color: colors.primaryText,
    },
    totalInvalid: {
        color: colors.warningText,
    },
    week: {
        gap: 12,
        paddingBottom: 14,
    },
    weekText: {
        flex: 1,
    },
    hint: {
        ...TEXT.label,
        color: colors.textMuted,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 4,
    },
    divided: {
        borderTopWidth: 1.5,
        borderTopColor: colors.line,
    },
    label: {
        ...TEXT.listItem,
        fontSize: 16,
        flex: 1,
        color: colors.text,
    },
});

export default ActivityHoursFields;
