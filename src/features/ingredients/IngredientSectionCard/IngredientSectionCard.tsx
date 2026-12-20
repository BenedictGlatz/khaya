/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { CARD_PADDING, SMALL_EDGE_WIDTH, cardSurface } from '@theme/surfaces';
import type { Ingredient } from '@core/storage/types';
import IngredientRow from '@features/ingredients/IngredientRow';
import { NO_SECTION } from '../stockState';
import type { IngredientSection } from '../stockState';

// The round badge with the section's number, and the dividers between rows.
const NUMBER_CIRCLE = 36;
const DIVIDER_WIDTH = 1.5;

/** Props of {@link IngredientSectionCard}. */
export interface IngredientSectionCardProps {
    section: IngredientSection;
    /** The section's title: its own name, "Section 3", or "No section". */
    title: string;
    selecting: boolean;
    isSelected: (id: number) => boolean;
    onPressIngredient: (ingredient: Ingredient) => void;
    onLongPressIngredient: (ingredient: Ingredient) => void;
}

/**
 * One store section of the ingredient list (#243): a header strip with the
 * section's number, its name and how many ingredients it holds, then its rows.
 * @param props - Component props, see {@link IngredientSectionCardProps}
 * @returns The card
 */
const IngredientSectionCard = ({
    section, title, selecting, isSelected, onPressIngredient, onLongPressIngredient,
}: IngredientSectionCardProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors, isDarkMode);
    return (
        <View style={styles.card} testID={`ingredient-section-${section.key}`}>
            <View style={styles.header}>
                {section.key === NO_SECTION ? null : (
                    <View style={styles.number}><Text style={styles.numberText}>{section.key}</Text></View>
                )}
                <Text style={styles.title} numberOfLines={1} accessibilityRole="header">{title}</Text>
                <Text style={styles.count}>{section.ingredients.length}</Text>
            </View>
            <View style={styles.rows}>
                {section.ingredients.map((ingredient, index) => (
                    <View key={ingredient.id} style={index > 0 ? styles.divided : null}>
                        <IngredientRow
                            ingredient={ingredient}
                            selecting={selecting}
                            checked={isSelected(ingredient.id)}
                            onPress={() => onPressIngredient(ingredient)}
                            onLongPress={() => onLongPressIngredient(ingredient)}
                        />
                    </View>
                ))}
            </View>
        </View>
    );
};

const createStyles = (colors: ThemeColors, isDarkMode: boolean) => StyleSheet.create({
    card: { ...cardSurface(colors, isDarkMode), overflow: 'hidden' },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: colors.surfaceLight,
        paddingHorizontal: CARD_PADDING,
        paddingVertical: 12,
    },
    number: {
        width: NUMBER_CIRCLE,
        height: NUMBER_CIRCLE,
        borderRadius: NUMBER_CIRCLE / 2,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.line,
        alignItems: 'center',
        justifyContent: 'center',
    },
    numberText: { fontFamily: FONT_FAMILY.body800, fontSize: 15, color: colors.text },
    title: { ...TEXT.cardTitle, fontSize: 20, flex: 1, color: colors.text },
    count: { fontFamily: FONT_FAMILY.body800, fontSize: 14, color: colors.textMuted },
    rows: { paddingHorizontal: CARD_PADDING },
    divided: { borderTopWidth: DIVIDER_WIDTH, borderTopColor: colors.line },
});

export default IngredientSectionCard;
