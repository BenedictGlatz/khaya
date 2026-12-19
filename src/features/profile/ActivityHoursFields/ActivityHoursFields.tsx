/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import InputField from '@shared/InputField';
import { ACTIVITY_KEYS, DEFAULT_PROFILE_FORM, HOURS_PER_DAY, isFullDay, totalActivityHours } from '../profileForm';
import type { ActivityKey } from '../profileForm';
import strings from './ActivityHoursFields.i18n';
import { FONT_FAMILY } from '@theme/typography';

// The fields come in rows of two.
const FIELDS_PER_ROW = 2;

/** Props of {@link ActivityHoursFields}. */
export interface ActivityHoursFieldsProps {
    /** The six fields as typed. */
    values: Record<ActivityKey, string>;
    onChange: (key: ActivityKey, text: string) => void;
}

/**
 * The hours a typical day splits into, from sleep to strenuous activity, and
 * their total, green at exactly 24 hours. The energy calculation needs all six.
 * @param props - Component props, see {@link ActivityHoursFieldsProps}
 * @returns The fields
 */
const ActivityHoursFields = ({ values, onChange }: ActivityHoursFieldsProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const totalHours = totalActivityHours(values);

    const rows: ActivityKey[][] = [];
    for (let index = 0; index < ACTIVITY_KEYS.length; index += FIELDS_PER_ROW) {
        rows.push(ACTIVITY_KEYS.slice(index, index + FIELDS_PER_ROW));
    }

    return (
        <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('title')}</Text>
            <Text style={styles.sectionSubtitle}>{t('subtitle')}</Text>

            {rows.map(row => (
                <View key={row.join()} style={styles.activityRow}>
                    {row.map(key => (
                        <InputField
                            key={key}
                            label={t(key)}
                            value={values[key]}
                            onChangeText={text => onChange(key, text)}
                            placeholder={DEFAULT_PROFILE_FORM.activities[key]}
                            keyboardType="numeric"
                            suffix="h"
                            style={styles.activityInput}
                        />
                    ))}
                </View>
            ))}

            <View style={styles.totalContainer}>
                <Text style={styles.totalLabel}>{t('totalHours')}</Text>
                <Text style={[styles.totalValue, isFullDay(totalHours) ? styles.totalValid : styles.totalInvalid]}>
                    {totalHours}/{HOURS_PER_DAY}
                </Text>
            </View>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    section: {
        marginBottom: 32,
    },
    sectionTitle: {
        fontSize: 20,
        fontFamily: FONT_FAMILY.body700,
        color: colors.primaryText,
        marginBottom: 8,
    },
    sectionSubtitle: {
        fontFamily: FONT_FAMILY.body600,
        fontSize: 14,
        color: colors.textSecondary,
        marginBottom: 16,
    },
    activityRow: {
        flexDirection: 'row',
        gap: 12,
    },
    activityInput: {
        flex: 1,
    },
    totalContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 16,
        backgroundColor: colors.surface,
        borderRadius: 12,
        marginTop: 8,
    },
    totalLabel: {
        fontFamily: FONT_FAMILY.body600,
        fontSize: 16,
        color: colors.textSecondary,
        marginRight: 8,
    },
    totalValue: {
        fontSize: 18,
        fontFamily: FONT_FAMILY.body800,
    },
    totalValid: {
        color: colors.success,
    },
    totalInvalid: {
        color: colors.warning,
    },
});

export default ActivityHoursFields;
