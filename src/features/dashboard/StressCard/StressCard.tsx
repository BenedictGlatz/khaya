/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import type { StressLevel } from '@core/utils/stress';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import StressScale from '@features/dashboard/StressScale';
import scaleStrings from '@features/dashboard/StressScale/StressScale.i18n';
import strings from './StressCard.i18n';

/** Props of {@link StressCard}. */
export interface StressCardProps {
    /** Today's level, or null while it is not rated. */
    level: StressLevel | null;
    onChange: (level: StressLevel | null) => void;
    /** Opens the sheet with the whole week. */
    onOpenWeek: () => void;
}

/**
 * Start's optional stress card (#317): how stressful today was, 1 to 5, with
 * a link to rate the days before or the whole week.
 * @param props - Component props, see {@link StressCardProps}
 * @returns The card
 */
const StressCard = ({ level, onChange, onOpenWeek }: StressCardProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const { t: tScale } = useTranslations(scaleStrings);

    return (
        <View testID="stress-card">
            <SectionHeader title={t('title')} actionLabel={t('week')} onAction={onOpenWeek} actionTestID="stress-open-week" />
            <Card style={styles.card}>
                <Text style={styles.question}>{t('question')}</Text>
                <StressScale level={level} onChange={onChange} testID="stress-today" />
                <Text style={[styles.note, level !== null && styles.noteSet]} testID="stress-note">
                    {level === null ? t('none') : t('level', { level, name: tScale(`level_${level}`) })}
                </Text>
            </Card>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: {
        gap: 12,
    },
    question: {
        ...TEXT.listItem,
        color: colors.text,
    },
    note: {
        ...TEXT.label,
        color: colors.textMuted,
    },
    noteSet: {
        color: colors.primaryText,
    },
});

export default StressCard;
