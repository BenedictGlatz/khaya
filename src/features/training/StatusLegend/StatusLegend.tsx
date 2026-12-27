/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { SetsStatus } from '@core/training';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import StatusFill from '../StatusFill';
import { useTrainingWords } from '../useTrainingWords';

const ALWAYS = ['best', 'trained', 'low'] as const;
const DOT = 16;

/** Props of {@link StatusLegend}. */
export interface StatusLegendProps {
    /** What is shown beside it: "potentially too much" is only explained where there is some. */
    shown: Iterable<SetsStatus>;
    /** In a line, wrapped where it is too long, and not in a column. */
    isRow?: boolean;
}

/**
 * What the colours of the muscles mean.
 * @param props - Component props, see {@link StatusLegendProps}
 * @returns The list
 */
const StatusLegend = ({ shown, isRow = false }: StatusLegendProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const words = useTrainingWords();
    const explained: SetsStatus[] = [...shown].includes('high') ? [...ALWAYS, 'high'] : [...ALWAYS];
    return (
        <View style={isRow ? styles.row : styles.column}>
            {explained.map(status => (
                <View key={status} style={styles.entry} testID={`legend-${status}`}>
                    <StatusFill status={status} width={DOT} height={DOT} />
                    <Text style={styles.meaning}>{words.status(status)}</Text>
                </View>
            ))}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    column: { gap: 10, flexShrink: 1 },
    row: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 20, rowGap: 8, paddingHorizontal: 4 },
    entry: { flexDirection: 'row', alignItems: 'center', gap: 9 },
    meaning: { ...TEXT.link, flexShrink: 1, color: colors.text },
});

export default StatusLegend;
