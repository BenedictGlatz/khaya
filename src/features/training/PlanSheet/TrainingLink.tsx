/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { TrainingDay } from '@core/training';
import { ChevronRightIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import strings from './PlanSheet.i18n';

/** Props of {@link TrainingLink}. */
export interface TrainingLinkProps {
    day: TrainingDay;
    /** Says that it is today's, where nothing else beside it does. */
    isToday?: boolean;
}

/**
 * A training in the schedule: its name with an arrow, as a tap opens it, and how many exercises it has.
 * @param props - Component props, see {@link TrainingLinkProps}
 * @returns What to put into the row's button
 */
const TrainingLink = ({ day, isToday = false }: TrainingLinkProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    return (
        <View style={styles.words}>
            <View style={styles.line}>
                <Text selectable={false} style={styles.name} numberOfLines={1}>{day.name}</Text>
                <ChevronRightIcon color={colors.textMuted} size={16} strokeWidth={2.8} />
            </View>
            <Text selectable={false} style={styles.detail} numberOfLines={1}>
                {isToday ? <Text style={styles.today}>{t('today')}</Text> : null}
                {isToday ? ' · ' : ''}{t('exercises', { count: day.exercises.length })}
            </Text>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    words: { flexShrink: 1 },
    line: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    name: { ...TEXT.listItem, flexShrink: 1, color: colors.text },
    detail: { ...TEXT.secondary, color: colors.textSecondary },
    today: { fontFamily: TEXT.link.fontFamily, color: colors.primaryText },
});

export default TrainingLink;
