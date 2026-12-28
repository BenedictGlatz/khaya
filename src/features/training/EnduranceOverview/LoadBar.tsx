import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import { LOAD_LEVELS } from '@core/training';
import type { LoadLevel } from '@core/training';
import { useTheme } from '@theme/ThemeContext';
import { loadColors } from '../WeeklySetsTile/loadColors';

/** Props of {@link LoadBar}. */
export interface LoadBarProps {
    level: LoadLevel;
    height: number;
}

/**
 * How much a muscle has to do as three pieces, one filled for light and all for high. Never finer: nobody knows it better.
 * @param props - Component props, see {@link LoadBarProps}
 * @returns The bar
 */
const LoadBar = ({ level, height }: LoadBarProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const filled = LOAD_LEVELS.length - LOAD_LEVELS.indexOf(level);
    return (
        <View style={styles.bar}>
            {LOAD_LEVELS.map((step, index) => (
                <View key={step} style={[styles.piece, { height, borderRadius: height / 2, backgroundColor: index < filled ? loadColors(isDarkMode)[level] : colors.track }]} />
            ))}
        </View>
    );
};

const styles = StyleSheet.create({
    bar: { flexDirection: 'row', gap: 4 },
    piece: { flex: 1 },
});

export default LoadBar;
