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
import { LoadLegend } from '../EnduranceOverview';
import StatusLegend from '../StatusLegend';
import type { PlanEndurance } from '../useEndurance';
import { useTrainingWords } from '../useTrainingWords';
import BodyFigures from './BodyFigures';
import LoadFigures from './LoadFigures';
import strings from './WeeklySetsTile.i18n';

const FIGURES_WIDTH = 172;

/** Props of {@link WeeklySetsTile}. */
export interface WeeklySetsTileProps {
    /** How well each body part is trained by the plan's week, from `statusOfSets`. */
    statusOf: ReadonlyMap<BodyPart, SetsStatus>;
    /** The endurance in the plan: a line below the figure, or the figure itself when the plan has nothing else (ADR 0073). */
    endurance: PlanEndurance;
    /** Opens the page with the bars. */
    onPress: () => void;
}

/**
 * The sets each muscle gets in a week, at a glance: a coloured body and what its colours mean.
 * @param props - Component props, see {@link WeeklySetsTileProps}
 * @returns The card
 */
const WeeklySetsTile = ({ statusOf, endurance, onPress }: WeeklySetsTileProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const words = useTrainingWords();
    const { focus, week, loads } = endurance;
    const isEnduranceOnly = focus === 'endurance';
    const title = t(isEnduranceOnly ? 'titleEndurance' : 'title');
    return (
        <Card onPress={onPress} style={styles.card} accessibilityLabel={title} testID="training-weekly-sets">
            <View style={styles.header}>
                <Text style={styles.title}>{title}</Text>
                <ChevronRightIcon color={colors.textMuted} size={20} strokeWidth={2.6} />
            </View>
            <View style={styles.content}>
                {isEnduranceOnly
                    ? <LoadFigures levelOf={new Map(loads.map(({ part, level }) => [part, level]))} width={FIGURES_WIDTH} label={t('pictureEndurance')} />
                    : <BodyFigures statusOf={statusOf} width={FIGURES_WIDTH} label={t('picture')} />}
                {isEnduranceOnly ? <LoadLegend /> : <StatusLegend shown={statusOf.values()} />}
            </View>
            {week ? (
                <View style={styles.endurance} testID="weekly-endurance">
                    <Text style={styles.sports} numberOfLines={1}>{isEnduranceOnly ? '' : `${t('endurance')} · `}{week.sports.map(words.sport).join(', ')}</Text>
                    <Text style={styles.minutes}>{words.minutes(week.minutes)}</Text>
                </View>
            ) : null}
        </Card>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: { paddingHorizontal: 14, paddingTop: 14, paddingBottom: 18, gap: 10 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    title: { ...TEXT.section, fontSize: 20, lineHeight: 24, color: colors.text },
    endurance: { flexDirection: 'row', alignItems: 'baseline', gap: 10, borderTopWidth: 1.5, borderTopColor: colors.line, paddingTop: 12, marginTop: 4, marginBottom: -4 },
    sports: { ...TEXT.link, flex: 1, color: colors.textSecondary },
    minutes: { ...TEXT.link, color: colors.text },
    content: { flexDirection: 'row', alignItems: 'center', gap: 22, paddingLeft: 2 },
});

export default WeeklySetsTile;
