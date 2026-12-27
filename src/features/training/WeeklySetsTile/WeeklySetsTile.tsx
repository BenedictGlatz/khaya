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
import StatusLegend from '../StatusLegend';
import BodyFigures from './BodyFigures';
import strings from './WeeklySetsTile.i18n';

const FIGURES_WIDTH = 172;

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
                <StatusLegend shown={statusOf.values()} />
            </View>
        </Card>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: { paddingHorizontal: 14, paddingTop: 14, paddingBottom: 18, gap: 10 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    title: { ...TEXT.section, fontSize: 20, lineHeight: 24, color: colors.text },
    content: { flexDirection: 'row', alignItems: 'center', gap: 22, paddingLeft: 2 },
});

export default WeeklySetsTile;
