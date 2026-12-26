/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { BodyPart, SetsStatus } from '@core/training';
import Card from '@shared/Card';
import { ChevronRightIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import StatusFill from '../StatusFill';
import BodyFigures from './BodyFigures';
import strings from './WeeklySetsTile.i18n';

const FIGURES_WIDTH = 172;
const DOT = 18;
const EXPLAINED = ['best', 'trained', 'low'] as const;

/** Props of {@link WeeklySetsTile}. */
export interface WeeklySetsTileProps {
    /** How well each body part is trained by the plan's week, from `statusOfSets`. */
    statusOf: ReadonlyMap<BodyPart, SetsStatus>;
    /** Opens the page with the bars. */
    onPress: () => void;
}

/**
 * The sets each muscle gets in a week, at a glance: a coloured body and what its colours mean.
 * @param props - Component props, see {@link WeeklySetsTileProps}
 * @returns The card
 */
const WeeklySetsTile = ({ statusOf, onPress }: WeeklySetsTileProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    return (
        <Card onPress={onPress} style={styles.card} accessibilityLabel={t('title')} testID="training-weekly-sets">
            <View style={styles.header}>
                <Text style={styles.title}>{t('title')}</Text>
                <ChevronRightIcon color={colors.textMuted} size={20} strokeWidth={2.6} />
            </View>
            <View style={styles.content}>
                <BodyFigures statusOf={statusOf} width={FIGURES_WIDTH} label={t('picture')} />
                <View style={styles.legend}>
                    {EXPLAINED.map(status => (
                        <View key={status} style={styles.entry}>
                            <StatusFill status={status} width={DOT} height={DOT} />
                            <Text style={styles.meaning}>{t(status)}</Text>
                        </View>
                    ))}
                </View>
            </View>
        </Card>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: { paddingHorizontal: 14, paddingTop: 14, paddingBottom: 18, gap: 10 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    title: { ...TEXT.section, fontSize: 20, lineHeight: 24, color: colors.text },
    content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 2, paddingRight: 10 },
    legend: { gap: 16 },
    entry: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    meaning: { ...TEXT.link, color: colors.text },
});

export default WeeklySetsTile;
