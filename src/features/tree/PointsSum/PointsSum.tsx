/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { LossReason, PartPoints } from '@core/score';
import Card from '@shared/Card';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import PointParts from '../PointParts';
import { usePointsWords } from '../PointsScreen/usePointsWords';

/** Props of {@link PointsSum}. */
export interface PointsSumProps {
    points: number;
    /** The most there was to reach. */
    most: number;
    /** Where the points come from; null for a day from before that was kept. */
    parts: readonly PartPoints[] | null;
    /** Why some did not count, on a single day. */
    reason?: LossReason;
    testID: string;
}

/**
 * The points of a day or of a month, and where they come from (#563).
 * @param props - Component props, see {@link PointsSumProps}
 * @returns The card
 */
const PointsSum = ({ points, most, parts, reason, testID }: PointsSumProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t, language } = usePointsWords();
    return (
        <Card style={styles.card} testID={testID}>
            <View style={styles.total}>
                <Text style={styles.points} testID={`${testID}-number`}>{points.toLocaleString(language)}</Text>
                <Text style={styles.of}>{t('ofMost', { most: most.toLocaleString(language) })}</Text>
            </View>
            {parts ? <PointParts parts={parts} credited={points} reason={reason} /> : <Text style={styles.of} testID="points-note">{t('noParts')}</Text>}
        </Card>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: { gap: 14 },
    total: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
    points: { ...TEXT.bigNumber, color: colors.text },
    of: { ...TEXT.secondary, color: colors.textSecondary },
});

export default PointsSum;
