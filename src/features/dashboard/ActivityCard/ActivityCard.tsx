/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import { DAY_TYPES } from '@core/calculations';
import type { DayType } from '@core/calculations';
import Button from '@shared/Button';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import SegmentedControl from '@shared/SegmentedControl';
import strings from './ActivityCard.i18n';

/** Props of {@link ActivityCard}. */
export interface ActivityCardProps {
    /** What kind of day today is, and by its weekday; null while every day is the same. */
    day: { type: DayType; planned: DayType } | null;
    /** The kcal target it gives. */
    target: number;
    onChange: (type: DayType) => void;
    /** Opens the profile, where the weekdays get their kinds. */
    onOpenProfile: () => void;
}

/**
 * Start's optional activity card (#401): whether today is a normal, a training or a rest day, to
 * change with one tap when a training is left out, and the calorie target that follows.
 * @param props - Component props, see {@link ActivityCardProps}
 * @returns The card
 */
const ActivityCard = ({ day, target, onChange, onOpenProfile }: ActivityCardProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t, language } = useTranslations(strings);

    return (
        <View testID="activity-card">
            <SectionHeader title={t('title')} actionLabel={day ? t('adjust') : undefined} onAction={day ? onOpenProfile : undefined} actionTestID="activity-adjust" />
            <Card style={styles.card}>
                {day ? (
                    <>
                        <SegmentedControl
                            options={DAY_TYPES.map(type => ({ value: type, label: t(type), testID: `activity-day-${type}` }))}
                            selected={day.type}
                            onSelect={onChange}
                            stretch
                        />
                        <View style={styles.line}>
                            <Text style={styles.target} testID="activity-target">{t('target', { target: target.toLocaleString(language) })}</Text>
                            {day.type === day.planned ? null : (
                                <Text style={styles.planned} testID="activity-planned">{t('planned', { type: t(day.planned) })}</Text>
                            )}
                        </View>
                    </>
                ) : (
                    <>
                        <Text style={styles.planned}>{t('setUpHint')}</Text>
                        <Button title={t('setUp')} onPress={onOpenProfile} variant="secondary" compact testID="activity-set-up" />
                    </>
                )}
            </Card>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: {
        gap: 12,
    },
    line: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        columnGap: 12,
    },
    target: {
        ...TEXT.listItem,
        color: colors.text,
    },
    planned: {
        ...TEXT.label,
        color: colors.textMuted,
    },
});

export default ActivityCard;
