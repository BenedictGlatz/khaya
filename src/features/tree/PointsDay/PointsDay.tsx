/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { DayScore, ScoreKey, ScorePart } from '@core/score';
import Card from '@shared/Card';
import ProgressBar from '@shared/ProgressBar';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { usePointsWords } from '../PointsScreen/usePointsWords';

// What the page names, in this order; what lies above and below these in the score is left out.
const SHOWN = ['training', 'steps', 'heart', 'food', 'sleep', 'contacts'] as const satisfies readonly ScoreKey[];

const flat = (parts: readonly ScorePart[]): ScorePart[] => parts.flatMap(part => [part, ...flat(part.parts)]);

/** Props of {@link PointsDay}. */
export interface PointsDayProps {
    points: number;
    /** What they consist of; missing for an older day. */
    score?: DayScore;
}

/**
 * The points of one day and, for the last days, where they come from (#563). A part that is not counted is not listed, as the others
 * share its points.
 * @param props - Component props, see {@link PointsDayProps}
 * @returns The card
 */
const PointsDay = ({ points, score }: PointsDayProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t, language } = usePointsWords();
    const number = (value: number): string => Math.round(value).toLocaleString(language);
    const parts = flat(score?.parts ?? []);
    const counted = SHOWN.map(key => ({ key, part: parts.find(part => part.key === key) })).filter(({ part }) => part?.isCounted);
    const sum = counted.reduce((total, { part }) => total + (part?.points ?? 0), 0);
    const noteOf = (): string | null => {
        if (!score) return t('noParts');
        if (score.total < score.earned) return t('wouldBe', { count: score.earned });
        // Rounding alone never makes a whole point.
        return sum - score.earned >= 1 ? t('withoutEntry') : null;
    };
    const note = noteOf();
    return (
        <Card style={styles.card} testID="points-day">
            <View style={styles.total}>
                <Text style={styles.points} testID="points-of-day">{points}</Text>
                <Text style={styles.of}>{t('ofMost')}</Text>
            </View>
            {counted.map(({ key, part }) => (part ? (
                <View key={key} style={styles.part} accessible accessibilityLabel={`${t(key)}: ${t('ofMax', { points: number(part.points), max: number(part.max) })}`} testID={`points-part-${key}`}>
                    <View style={styles.row}>
                        <Text style={styles.name}>{t(key)}</Text>
                        <Text style={styles.value}>{t('ofMax', { points: number(part.points), max: number(part.max) })}</Text>
                    </View>
                    <ProgressBar progress={part.max > 0 ? part.points / part.max : 0} />
                </View>
            ) : null))}
            {note ? <Text style={styles.note} testID="points-note">{note}</Text> : null}
        </Card>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: { gap: 16 },
    total: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
    points: { ...TEXT.bigNumber, color: colors.text },
    of: { ...TEXT.secondary, color: colors.textSecondary },
    part: { gap: 6 },
    row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
    name: { ...TEXT.listItem, color: colors.text },
    value: { ...TEXT.label, color: colors.textSecondary },
    note: { ...TEXT.secondary, color: colors.textSecondary },
});

export default PointsDay;
