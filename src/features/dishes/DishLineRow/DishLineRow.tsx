/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import InputField from '@shared/InputField';
import { CloseIcon } from '@shared/icons';
import { lineNutrition, parseGrams } from '../dishDraft';
import type { DraftIngredient } from '../dishDraft';
import strings from './DishLineRow.i18n';

// The grams field is as wide as a four-digit amount with its unit; the cross is drawn small.
const GRAMS_FIELD_WIDTH = 104;
const REMOVE_ICON_SIZE = 18;
const ROW_PADDING = 12;
const REMOVE_HIT_SLOP = 10;
// Of a supplement a dish may hold a few milligrams.
const GRAMS_FORMAT = { maximumFractionDigits: 3, useGrouping: false } as const;

/** Props of {@link DishLineRow}. */
export interface DishLineRowProps {
    line: DraftIngredient;
    /** Called with the grams as typed. */
    onChangeGrams: (text: string) => void;
    onRemove: () => void;
    /** Draws the line that separates it from the row above; left out for the first row. */
    divided: boolean;
}

/**
 * One ingredient of the dish being edited (#243): its name and calories, the grams to change,
 * and a cross that takes it out of the dish. The rows sit together in one card.
 * @param props - Component props, see {@link DishLineRowProps}
 * @returns The row
 */
const DishLineRow = ({ line, onChangeGrams, onRemove, divided }: DishLineRowProps): ReactElement => {
    const { colors } = useTheme();
    const { t, language } = useTranslations(strings);
    // Kept as typed, so that "0," on the way to "0,5" stays, as long as it still means the line's grams.
    const [typed, setTyped] = useState<string | null>(null);
    const grams = typed !== null && parseGrams(typed) === line.grams ? typed : line.grams.toLocaleString(language, GRAMS_FORMAT);
    const styles = createStyles(colors);
    const calories = Math.round(lineNutrition(line).calories);

    return (
        <View style={[styles.row, divided ? styles.divided : null]}>
            <View style={styles.texts}>
                <Text style={styles.name}>{line.ingredientName}</Text>
                <Text style={styles.calories}>{t('calories', { calories })}</Text>
            </View>
            <View style={styles.grams}>
                <InputField
                    value={grams}
                    onChangeText={text => {
                        setTyped(text);
                        onChangeGrams(text);
                    }}
                    keyboardType="decimal-pad"
                    suffix="g"
                    onCard
                    style={styles.gramsField}
                    inputStyle={styles.gramsInput}
                    testID={`dish-line-grams-${line.ingredientId}`}
                    accessibilityLabel={t('amount', { name: line.ingredientName })}
                    // A tap selects the 100 g a new line starts with, so typing replaces it.
                    selectTextOnFocus
                />
            </View>
            <Pressable
                onPress={onRemove}
                style={styles.remove}
                hitSlop={REMOVE_HIT_SLOP}
                accessibilityRole="button"
                accessibilityLabel={t('remove', { name: line.ingredientName })}
                testID={`dish-line-remove-${line.ingredientId}`}
            >
                <CloseIcon color={colors.textSecondary} size={REMOVE_ICON_SIZE} />
            </Pressable>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingVertical: ROW_PADDING,
    },
    divided: {
        borderTopWidth: StyleSheet.hairlineWidth * 2,
        borderTopColor: colors.edge,
    },
    texts: {
        flex: 1,
        gap: 2,
    },
    name: {
        ...TEXT.listItem,
        color: colors.text,
    },
    calories: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    grams: {
        width: GRAMS_FIELD_WIDTH,
    },
    gramsField: {
        marginBottom: 0,
    },
    remove: {
        padding: 6,
    },
    gramsInput: {
        textAlign: 'right',
    },
});

export default DishLineRow;
