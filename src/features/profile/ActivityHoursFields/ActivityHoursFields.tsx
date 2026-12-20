/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import Card from '@shared/Card';
import IconButton from '@shared/IconButton';
import SectionHeader from '@shared/SectionHeader';
import { MinusIcon, PlusIcon } from '@shared/icons';
import { ACTIVITY_KEYS, HOURS_PER_DAY, isFullDay, stepActivityHours, totalActivityHours } from '@features/profile/profileForm';
import type { ActivityKey } from '@features/profile/profileForm';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import i18n from '@i18n/i18n';
import strings from './ActivityHoursFields.i18n';

const STEP_ICON_SIZE = 18;

/** Props of {@link ActivityHoursFields}. */
export interface ActivityHoursFieldsProps {
    /** The six activities' hours as stored in the form. */
    values: Record<ActivityKey, string>;
    onChange: (key: ActivityKey, text: string) => void;
}

/**
 * The hours a typical day splits into, from sleep to strenuous activity (#243):
 * a row each with − and + for an hour less or more, and the total in the
 * heading, green at exactly 24 hours. The energy calculation needs all six.
 * @param props - Component props, see {@link ActivityHoursFieldsProps}
 * @returns The section
 */
const ActivityHoursFields = ({ values, onChange }: ActivityHoursFieldsProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const totalHours = totalActivityHours(values);
    const formatHours = (hours: number): string => hours.toLocaleString(i18n.language, { maximumFractionDigits: 1 });

    return (
        <View>
            <SectionHeader title={t('title')}>
                <Text style={[styles.total, isFullDay(totalHours) ? styles.totalValid : styles.totalInvalid]} testID="activity-total">
                    {t('total', { hours: formatHours(totalHours), day: HOURS_PER_DAY })}
                </Text>
            </SectionHeader>
            <Card>
                {ACTIVITY_KEYS.map((key, index) => (
                    <View key={key} style={[styles.row, index > 0 ? styles.divided : null]}>
                        <Text style={styles.label}>{t(key)}</Text>
                        <IconButton onPress={() => onChange(key, stepActivityHours(values[key], -1))} accessibilityLabel={t('less', { activity: t(key) })} testID={`activity-${key}-less`}>
                            <MinusIcon color={colors.text} size={STEP_ICON_SIZE} />
                        </IconButton>
                        <Text style={styles.value} testID={`activity-${key}`}>
                            {formatHours(parseFloat(values[key]) || 0)}
                            <Text style={styles.unit}> h</Text>
                        </Text>
                        <IconButton onPress={() => onChange(key, stepActivityHours(values[key], 1))} accessibilityLabel={t('more', { activity: t(key) })} testID={`activity-${key}-more`}>
                            <PlusIcon color={colors.text} size={STEP_ICON_SIZE} />
                        </IconButton>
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
        color: colors.warning,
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
    value: {
        fontFamily: FONT_FAMILY.display700,
        fontSize: 20,
        minWidth: 44,
        textAlign: 'center',
        color: colors.text,
    },
    unit: {
        fontFamily: FONT_FAMILY.body700,
        fontSize: 13,
        color: colors.textSecondary,
    },
});

export default ActivityHoursFields;
