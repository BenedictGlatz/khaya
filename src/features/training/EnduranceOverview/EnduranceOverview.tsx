/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { EnduranceWeek, Muscle, PartLoad } from '@core/training';
import SectionHeader from '@shared/SectionHeader';
import StudyNote from '@shared/StudyNote';
import { ChevronRightIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import LoadFigures from '../WeeklySetsTile/LoadFigures';
import { useTrainingWords } from '../useTrainingWords';
import LoadBar from './LoadBar';
import LoadLegend from './LoadLegend';
import strings from './EnduranceOverview.i18n';

const FIGURES_WIDTH = 150;
const BAR_HEIGHT = 10;

/** Props of {@link EnduranceOverview}. */
export interface EnduranceOverviewProps {
    week: EnduranceWeek;
    /** The parts it demands, the most demanded first. */
    loads: readonly PartLoad[];
    /** Opens the sheet of a muscle; left out, the rows are only to read. */
    onOpenMuscle?: (muscle: Muscle) => void;
}

/**
 * The muscles of a plan with endurance alone: the same figure as for the sets, in steps of one neutral tone, and a bar of the same
 * steps for every part it demands (ADR 0073).
 * @param props - Component props, see {@link EnduranceOverviewProps}
 * @returns The view
 */
const EnduranceOverview = ({ week, loads, onOpenMuscle }: EnduranceOverviewProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const words = useTrainingWords();
    const levelOf = new Map(loads.map(({ part, level }) => [part, level]));

    const renderPart = (load: PartLoad, index: number): ReactElement => {
        const name = words.loadedPart(load);
        const label = `${name}: ${words.load(load.level)}`;
        const content = (
            <>
                <View style={styles.line}>
                    <Text style={styles.name}>{name}</Text>
                    <Text style={styles.level}>{words.load(load.level)}</Text>
                    {onOpenMuscle ? <ChevronRightIcon color={colors.textMuted} size={16} strokeWidth={2.6} /> : null}
                </View>
                <LoadBar level={load.level} height={BAR_HEIGHT} />
            </>
        );
        const style = [styles.part, index > 0 ? styles.divider : null];
        const testID = `load-${load.part}`;
        return onOpenMuscle
            ? <Pressable key={load.part} style={style} onPress={() => onOpenMuscle(load.muscle)} accessibilityRole="button" accessibilityLabel={label} accessibilityHint={t('open', { muscle: name })} testID={testID}>{content}</Pressable>
            : <View key={load.part} style={style} accessible accessibilityLabel={label} testID={testID}>{content}</View>;
    };

    return (
        <View style={styles.content} testID="endurance-overview">
            <View style={styles.overview}>
                <LoadFigures levelOf={levelOf} width={FIGURES_WIDTH} label={t('figure')} />
                <View style={styles.summary}>
                    <View>
                        <Text style={styles.minutes} testID="endurance-minutes">{words.minutes(week.minutes)}</Text>
                        <Text style={styles.detail}>{t('perWeek', { sports: week.sports.map(words.sport).join(', ') })}</Text>
                    </View>
                    <LoadLegend />
                </View>
            </View>
            <StudyNote topic="enduranceAndStrength" />
            <View>
                <SectionHeader title={t('demanded')} />
                {loads.length > 0 ? loads.map(renderPart) : <Text style={styles.detail} testID="load-none">{t('noMuscles')}</Text>}
            </View>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    content: { gap: 14 },
    overview: { flexDirection: 'row', alignItems: 'center', gap: 18, paddingHorizontal: 3, paddingTop: 11 },
    summary: { flex: 1, gap: 10 },
    minutes: { fontFamily: FONT_FAMILY.display700, fontSize: 32, lineHeight: 36, color: colors.text },
    detail: { ...TEXT.secondary, color: colors.textSecondary },
    part: { gap: 7, paddingTop: 10, paddingBottom: 13 },
    divider: { borderTopWidth: 1.5, borderTopColor: colors.line },
    line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    name: { ...TEXT.button, flex: 1, color: colors.text },
    level: { ...TEXT.link, fontFamily: TEXT.label.fontFamily, color: colors.textSecondary },
});

export default EnduranceOverview;
