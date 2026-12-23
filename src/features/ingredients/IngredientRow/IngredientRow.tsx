/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY } from '@theme/typography';
import { formatGrams } from '@core/utils/amounts';
import { useTranslations } from '@i18n/useTranslations';
import type { Ingredient } from '@core/storage/types';
import SelectableRow from '@shared/SelectableRow';
import { stockPieces, stockStatus } from '../stockState';
import strings from './IngredientRow.i18n';

// The stock bar's pieces: their length, thickness and the room between them.
const PIECE_WIDTH = 22;
const PIECE_HEIGHT = 8;
const PIECE_GAP = 4;

/** Props of {@link IngredientRow}. */
export interface IngredientRowProps {
    ingredient: Ingredient;
    selecting: boolean;
    checked: boolean;
    onPress: () => void;
    onLongPress: () => void;
}

/**
 * One ingredient inside its store section's card (#243): name, calories and
 * package size, and at the right the stock with a bar of a piece per package.
 * Less than a package left is "low" in the warning colour, none is "empty".
 * @param props - Component props, see {@link IngredientRowProps}
 * @returns The row
 */
const IngredientRow = ({ ingredient, selecting, checked, onPress, onLongPress }: IngredientRowProps): ReactElement => {
    const { colors } = useTheme();
    const { t, language } = useTranslations(strings);
    const styles = createStyles(colors);
    const status = stockStatus(ingredient);
    const grams = formatGrams(ingredient.gramsInStock, language);
    const stockText = status === 'empty' ? t('empty') : status === 'low' ? t('low', { grams }) : t('stock', { grams });
    const fillColor = status === 'ok' ? colors.primary : colors.warning;

    return (
        <SelectableRow
            flat
            testID={`ingredient-row-${ingredient.id}`}
            checkTestID={`ingredient-check-${ingredient.id}`}
            selecting={selecting}
            checked={checked}
            onPress={onPress}
            onLongPress={onLongPress}
            label={ingredient.name}
        >
            <View style={styles.line}>
                <View style={styles.texts}>
                    <Text style={styles.name} numberOfLines={2}>{ingredient.name}</Text>
                    <Text style={styles.details}>
                        {t('details', { kcal: Math.round(ingredient.caloriesPer100g), grams: ingredient.gramsPerPackage })}
                    </Text>
                </View>
                <View style={styles.stock}>
                    <Text style={[styles.stockText, status === 'ok' ? null : styles.stockWarning]} testID={`ingredient-stock-${ingredient.id}`}>
                        {stockText}
                    </Text>
                    <View style={styles.bar}>
                        {stockPieces(ingredient.gramsInStock, ingredient.gramsPerPackage).map((fill, index) => (
                            // The pieces never move, so their place is their key.
                            <View key={`piece-${index}`} style={styles.piece}>
                                <View style={[styles.fill, { width: `${Math.round(fill * 100)}%`, backgroundColor: fillColor }]} />
                            </View>
                        ))}
                    </View>
                </View>
            </View>
        </SelectableRow>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    texts: { flex: 1, minWidth: 0 },
    name: { fontFamily: FONT_FAMILY.body800, fontSize: 17, color: colors.text },
    details: { fontFamily: FONT_FAMILY.body700, fontSize: 13.5, color: colors.textSecondary, marginTop: 2 },
    stock: { alignItems: 'flex-end', gap: 8 },
    stockText: { fontFamily: FONT_FAMILY.body800, fontSize: 15, color: colors.text },
    stockWarning: { color: colors.warningText },
    bar: { flexDirection: 'row', gap: PIECE_GAP },
    piece: {
        width: PIECE_WIDTH,
        height: PIECE_HEIGHT,
        borderRadius: PIECE_HEIGHT / 2,
        backgroundColor: colors.track,
        overflow: 'hidden',
    },
    fill: { height: '100%', borderRadius: PIECE_HEIGHT / 2 },
});

export default IngredientRow;
