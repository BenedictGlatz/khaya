import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import type { Nutrition } from '@core/calculations';
import strings from './DishTotalsCard.i18n';
import { FONT_FAMILY } from '@theme/typography';

/** Props of {@link DishTotalsCard}. */
export interface DishTotalsCardProps {
    /** Totals of the whole recipe, unrounded. */
    totals: Nutrition;
}

/**
 * Calories, macros and cost of the recipe being edited, updated as its lines change.
 * @param props - Component props, see {@link DishTotalsCardProps}
 * @returns The card
 */
const DishTotalsCard = ({ totals }: DishTotalsCardProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);

    const macros = [
        { label: t('common:protein'), grams: totals.protein },
        { label: t('common:carbs'), grams: totals.carbs },
        { label: t('common:fat'), grams: totals.fat },
    ];

    return (
        <View style={[styles.totalsCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.totalsTitle, { color: colors.text }]}>{t('title')}</Text>
            <View style={styles.totalsRow}>
                <View style={styles.totalItem}>
                    <Text style={[styles.totalValue, { color: colors.primaryText }]}>{Math.round(totals.calories)}</Text>
                    <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>{t('common:kcal')}</Text>
                </View>
                {macros.map(macro => (
                    <View key={macro.label} style={styles.totalItem}>
                        <Text style={[styles.totalValue, { color: colors.text }]}>{Math.round(macro.grams)}g</Text>
                        <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>{macro.label}</Text>
                    </View>
                ))}
            </View>
            <Text style={[styles.priceTotal, { color: colors.primaryText }]}>
                {t('totalCost', { price: totals.price.toFixed(2) })}
            </Text>
        </View>
    );
};

const styles = StyleSheet.create({
    totalsCard: {
        padding: 16,
        borderRadius: 12,
        marginTop: 24,
        marginBottom: 16,
    },
    totalsTitle: {
        fontSize: 16,
        fontFamily: FONT_FAMILY.body700,
        marginBottom: 12,
    },
    totalsRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginBottom: 12,
    },
    totalItem: {
        alignItems: 'center',
    },
    totalValue: {
        fontSize: 18,
        fontFamily: FONT_FAMILY.body700,
    },
    totalLabel: {
        fontFamily: FONT_FAMILY.body600,
        fontSize: 12,
        marginTop: 2,
    },
    priceTotal: {
        textAlign: 'center',
        fontSize: 14,
        fontFamily: FONT_FAMILY.body700,
    },
});

export default DishTotalsCard;
