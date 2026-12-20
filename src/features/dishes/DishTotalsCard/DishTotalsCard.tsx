/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import type { Nutrition } from '@core/calculations';
import Card from '@shared/Card';
import MacroLine from '@shared/MacroLine';
import strings from './DishTotalsCard.i18n';

/** Props of {@link DishTotalsCard}. */
export interface DishTotalsCardProps {
    /** Totals of the whole recipe, unrounded. */
    totals: Nutrition;
    /** How many servings the recipe makes; the calories and macros are shown per serving. */
    servings: number;
}

/**
 * Calories and macros of one serving of the dish being edited, with the whole recipe's calories
 * and cost beside them (#243), updated as its lines change.
 * @param props - Component props, see {@link DishTotalsCardProps}
 * @returns The card
 */
const DishTotalsCard = ({ totals, servings }: DishTotalsCardProps): ReactElement => {
    const { colors } = useTheme();
    const { t, language } = useTranslations(strings);
    const styles = createStyles(colors);
    const portions = Math.max(1, servings);
    const number = (value: number): string => Math.round(value).toLocaleString(language);

    return (
        <Card testID="dish-totals">
            <View style={styles.header}>
                <Text style={styles.title}>{t('title')}</Text>
                <Text style={styles.cost}>{t('totalCost', { price: totals.price.toLocaleString(language, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) })}</Text>
            </View>
            <View style={styles.calories}>
                <Text style={styles.perServing} testID="dish-totals-calories">{number(totals.calories / portions)}</Text>
                <Text style={styles.caption}>{t('perServing', { total: number(totals.calories) })}</Text>
            </View>
            <MacroLine protein={totals.protein / portions} carbs={totals.carbs / portions} fat={totals.fat / portions} />
        </Card>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    header: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        columnGap: 10,
    },
    title: {
        ...TEXT.cardTitle,
        fontSize: 19,
        color: colors.text,
    },
    cost: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    calories: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'baseline',
        columnGap: 8,
        marginTop: 10,
        marginBottom: 8,
    },
    perServing: {
        ...TEXT.cardNumber,
        color: colors.text,
    },
    caption: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
});

export default DishTotalsCard;
