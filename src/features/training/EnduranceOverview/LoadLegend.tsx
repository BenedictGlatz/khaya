/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LOAD_LEVELS } from '@core/training';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { loadColors } from '../WeeklySetsTile/loadColors';
import { useTrainingWords } from '../useTrainingWords';

const DOT = 16;

/**
 * What the tones of the figure with the endurance mean.
 * @returns The list
 */
const LoadLegend = (): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors);
    const words = useTrainingWords();
    return (
        <View style={styles.column}>
            {LOAD_LEVELS.map(level => (
                <View key={level} style={styles.entry} testID={`legend-${level}`}>
                    <View style={[styles.dot, { backgroundColor: loadColors(isDarkMode)[level] }]} />
                    <Text style={styles.meaning}>{words.load(level)}</Text>
                </View>
            ))}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    column: { gap: 10, flexShrink: 1 },
    entry: { flexDirection: 'row', alignItems: 'center', gap: 9 },
    dot: { width: DOT, height: DOT, borderRadius: DOT / 2 },
    meaning: { ...TEXT.link, flexShrink: 1, color: colors.text },
});

export default LoadLegend;
