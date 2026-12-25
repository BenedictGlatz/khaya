/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import type { ActivityHours } from '@core/calculations';
import Button from '@shared/Button';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import type { TodaysActivity } from '@shared/useGoalProfile';
import ActivityDay from './ActivityDay';
import strings from './ActivityCard.i18n';

// What changes from one day to the next: a training left out, a day on the sofa. The sheet has all six.
const CARD_ACTIVITIES: readonly (keyof ActivityHours)[] = ['stressful', 'walkStand', 'sitLie'];

/** Props of {@link ActivityCard}. */
export interface ActivityCardProps {
    /** Today's activity; null without a profile. */
    activity: TodaysActivity | null;
    /** The kcal target it gives. */
    target: number;
    /** Whether the training card says what kind of day it is. */
    onlyExtras: boolean;
    /** Opens the sheet with all six activities. */
    onOpenAll: () => void;
    onOpenProfile: () => void;
}

/**
 * Start's optional activity card (#401, #420): today's hours as the profile has them, to change for
 * today only, with the calorie target that follows at once.
 * @param props - Component props, see {@link ActivityCardProps}
 * @returns The card
 */
const ActivityCard = ({ activity, target, onlyExtras, onOpenAll, onOpenProfile }: ActivityCardProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);

    return (
        <View testID="activity-card">
            <SectionHeader title={t('title')} actionLabel={activity ? t('allHours') : undefined} onAction={activity ? onOpenAll : undefined} actionTestID="activity-all" />
            <Card style={styles.card}>
                {activity ? (
                    <ActivityDay activity={activity} target={target} activities={CARD_ACTIVITIES} onlyExtras={onlyExtras} testIDPrefix="today" />
                ) : (
                    <>
                        <Text style={styles.hint}>{t('noProfile')}</Text>
                        <Button title={t('openProfile')} onPress={onOpenProfile} variant="secondary" compact testID="activity-open-profile" />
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
    hint: {
        ...TEXT.label,
        color: colors.textMuted,
    },
});

export default ActivityCard;
