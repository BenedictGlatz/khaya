/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { MIN_TOUCH_TARGET } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import { DAY_TYPES, stepDayActivity } from '@core/calculations';
import type { ActivityHours } from '@core/calculations';
import { formatSigned } from '@core/utils/signedNumber';
import ActivityHourRows from '@shared/ActivityHourRows';
import SegmentedControl from '@shared/SegmentedControl';
import type { TodaysActivity } from '@shared/useGoalProfile';
import strings from './ActivityCard.i18n';

/** Props of {@link ActivityDay}. */
export interface ActivityDayProps {
    activity: TodaysActivity;
    /** Today's kcal target. */
    target: number;
    /** The activities to show; all six unless given. */
    activities?: readonly (keyof ActivityHours)[];
    /** Whether the training card says what kind of day it is: then it is only named here (#500). */
    onlyExtras: boolean;
    testIDPrefix: string;
}

/**
 * Today's activity to change (#420), on the card and in its sheet: the kind of day, when the weekdays
 * differ and no training card is there for it, the calorie target that follows, and the hours. The day stays 24 hours: sitting makes up for a change.
 * @param props - Component props, see {@link ActivityDayProps}
 * @returns The controls
 */
const ActivityDay = ({ activity, target, activities, onlyExtras, testIDPrefix }: ActivityDayProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t, language } = useTranslations(strings);

    return (
        <View style={styles.parts}>
            {onlyExtras ? <Text style={styles.change} testID={`${testIDPrefix}-basis`}>{t(`basis_${activity.type ?? 'normal'}`)}</Text> : null}
            {activity.type === null || onlyExtras ? null : (
                <SegmentedControl
                    options={DAY_TYPES.map(type => ({ value: type, label: t(type), testID: `${testIDPrefix}-day-${type}` }))}
                    selected={activity.type}
                    onSelect={activity.setType}
                    stretch
                />
            )}
            <View style={styles.line}>
                <Text style={styles.target} testID={`${testIDPrefix}-target`}>{t('target', { target: target.toLocaleString(language) })}</Text>
                {activity.changed ? (
                    <>
                        <Text style={styles.change} testID={`${testIDPrefix}-change`}>{t('change', { change: formatSigned(activity.calorieChange, language, 0) })}</Text>
                        <TouchableOpacity style={styles.reset} onPress={activity.reset} accessibilityRole="button" testID={`${testIDPrefix}-reset`}>
                            <Text style={styles.resetText}>{t('reset')}</Text>
                        </TouchableOpacity>
                    </>
                ) : null}
            </View>
            <ActivityHourRows
                hours={activity.hours}
                activities={activities}
                onStep={(name, direction) => activity.setHours(stepDayActivity(activity.hours, name, direction))}
                testIDPrefix={testIDPrefix}
            />
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    parts: {
        gap: 8,
    },
    // As tall as with the button, so the rows below stay put when it comes and goes.
    line: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        columnGap: 10,
        minHeight: MIN_TOUCH_TARGET,
    },
    target: {
        ...TEXT.listItem,
        color: colors.text,
    },
    change: {
        ...TEXT.label,
        color: colors.textMuted,
    },
    reset: {
        marginLeft: 'auto',
        minHeight: MIN_TOUCH_TARGET,
        justifyContent: 'center',
    },
    resetText: {
        ...TEXT.link,
        color: colors.primaryText,
    },
});

export default ActivityDay;
