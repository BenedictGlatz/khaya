/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { EnduranceSource, LoadLevel } from '@core/training';
import StudyNote from '@shared/StudyNote';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { LoadBar } from '../EnduranceOverview';
import { useTrainingWords } from '../useTrainingWords';
import strings from './MuscleSheet.i18n';

const BAR_HEIGHT = 10;

/** Props of {@link MuscleEndurance}. */
export interface MuscleEnduranceProps {
    /** The endurance that demands the muscle, at least one. */
    sources: readonly EnduranceSource[];
    /** How much the muscle has to do altogether, sets included. */
    total: LoadLevel | null;
}

/**
 * What endurance asks of a muscle beside its sets: the sports with their minutes, how much the muscle has to do altogether, and what
 * strength and endurance each are good for.
 * @param props - Component props, see {@link MuscleEnduranceProps}
 * @returns The section
 */
const MuscleEndurance = ({ sources, total }: MuscleEnduranceProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t, language } = useTranslations(strings);
    const words = useTrainingWords();
    const renderSource = ({ sport, effort, names, minutes }: EnduranceSource): ReactElement => (
        <View key={`${sport} ${effort}`} style={styles.source} testID={`muscle-endurance-${sport}-${effort}`}>
            <Text style={styles.name}>{words.sport(sport)}</Text>
            <Text style={styles.detail}>{t('perWeek', { minutes: words.minutes(minutes), effort: words.effort(effort).toLocaleLowerCase(language) })}</Text>
            {/* An exercise named like its sport says nothing more. */}
            {names.some(name => name !== words.sport(sport)) ? <Text style={styles.detail}>{names.join(', ')}</Text> : null}
        </View>
    );
    return (
        <View style={styles.section} testID="muscle-endurance">
            <Text style={styles.heading}>{t('endurance')}</Text>
            {sources.map(renderSource)}
            {total ? (
                <View style={styles.total} accessible accessibilityLabel={`${t('total')}: ${words.load(total)}`} testID="muscle-load">
                    <View style={styles.line}>
                        <Text style={styles.name}>{t('total')}</Text>
                        <Text style={styles.name}>{words.load(total)}</Text>
                    </View>
                    <LoadBar level={total} height={BAR_HEIGHT} />
                </View>
            ) : null}
            <View style={styles.effects}>
                <Text style={styles.detail}><Text style={styles.word}>{words.sport('strength')}: </Text>{t('strengthDoes')}</Text>
                <Text style={styles.detail}><Text style={styles.word}>{t('endurance')}: </Text>{t('enduranceDoes')}</Text>
            </View>
            <StudyNote topic="trainingBoth" />
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    section: { gap: 10, paddingTop: 16 },
    heading: { ...TEXT.section, fontSize: 19, lineHeight: 23, color: colors.text },
    source: { gap: 2 },
    name: { ...TEXT.button, color: colors.text },
    detail: { ...TEXT.secondary, fontFamily: TEXT.label.fontFamily, color: colors.textSecondary },
    total: { gap: 8, borderTopWidth: 1.5, borderTopColor: colors.line, paddingTop: 12, marginTop: 2 },
    line: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
    effects: { gap: 4, backgroundColor: colors.background, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 12, marginTop: 4 },
    word: { color: colors.text, fontFamily: TEXT.link.fontFamily },
});

export default MuscleEndurance;
