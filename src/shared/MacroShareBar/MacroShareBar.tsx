import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { CALORIES_PER_GRAM } from '@core/constants';
import type { MacroGrams } from '@shared/MacroBars';

// The bar's thickness and the room between its pieces.
const BAR_HEIGHT = 8;
const PIECE_GAP = 3;

/** Props of {@link MacroShareBar}. */
export interface MacroShareBarProps {
    /** Grams of the three macros. */
    values: MacroGrams;
    testID?: string;
}

/**
 * The share of each macro in the calories, as one bar in three pieces (#243):
 * protein, carbs and fat in their colours, each as long as its share.
 * Shows an empty track while there are no calories.
 * @param props - Component props, see {@link MacroShareBarProps}
 * @returns The bar
 */
const MacroShareBar = ({ values, testID }: MacroShareBarProps): ReactElement => {
    const { colors } = useTheme();
    const pieces = [
        { key: 'protein', calories: values.protein * CALORIES_PER_GRAM.protein, color: colors.protein },
        { key: 'carbs', calories: values.carbs * CALORIES_PER_GRAM.carbs, color: colors.carbs },
        { key: 'fat', calories: values.fat * CALORIES_PER_GRAM.fat, color: colors.fat },
    ].filter(piece => piece.calories > 0);

    return (
        <View style={styles.bar} testID={testID}>
            {pieces.length === 0 ? <View style={[styles.piece, styles.empty, { backgroundColor: colors.track }]} /> : null}
            {pieces.map(piece => (
                <View key={piece.key} style={[styles.piece, { flexGrow: piece.calories, backgroundColor: piece.color }]} />
            ))}
        </View>
    );
};

const styles = StyleSheet.create({
    bar: { flexDirection: 'row', gap: PIECE_GAP, height: BAR_HEIGHT },
    piece: { flexBasis: 0, borderRadius: BAR_HEIGHT / 2 },
    empty: { flexGrow: 1 },
});

export default MacroShareBar;
