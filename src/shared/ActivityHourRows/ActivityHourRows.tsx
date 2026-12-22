/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import { ACTIVITY_NAMES } from '@core/calculations';
import type { ActivityHours } from '@core/calculations';
import Stepper from '@shared/Stepper';
import strings from './ActivityHourRows.i18n';

/** Props of {@link ActivityHourRows}. */
export interface ActivityHourRowsProps {
    hours: ActivityHours;
    /** Called for a tap on an activity's plus (1) or minus (-1). */
    onStep: (activity: keyof ActivityHours, direction: 1 | -1) => void;
    /** The activities to show; all six unless given. */
    activities?: readonly (keyof ActivityHours)[];
    /** A line above the first row too, when something stands over it. */
    dividedFromAbove?: boolean;
    /** The values get this and the activity as testID, their buttons `-less` and `-more` after it. */
    testIDPrefix: string;
}

/**
 * The hours of a day's activities, a row each with − and + (#243): a typical day in the profile, and
 * today on Start's activity card (#420).
 * @param props - Component props, see {@link ActivityHourRowsProps}
 * @returns The rows
 */
const ActivityHourRows = ({ hours, onStep, activities = ACTIVITY_NAMES, dividedFromAbove = false, testIDPrefix }: ActivityHourRowsProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t, language } = useTranslations(strings);

    return (
        <View>
            {activities.map((activity, index) => (
                <View key={activity} style={[styles.row, index > 0 || dividedFromAbove ? styles.divided : null]}>
                    <Text style={styles.label}>{t(activity)}</Text>
                    <Stepper
                        value={hours[activity].toLocaleString(language, { maximumFractionDigits: 1 })}
                        unit="h"
                        onDecrease={() => onStep(activity, -1)}
                        onIncrease={() => onStep(activity, 1)}
                        decreaseLabel={t('less', { activity: t(activity) })}
                        increaseLabel={t('more', { activity: t(activity) })}
                        canDecrease={hours[activity] > 0}
                        testID={`${testIDPrefix}-${activity}`}
                    />
                </View>
            ))}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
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

export default ActivityHourRows;
