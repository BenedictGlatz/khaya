/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import Card from '@shared/Card';
import CheckCircle from '@shared/CheckCircle';
import { TEXT } from '@theme/typography';
import { MIN_TOUCH_TARGET } from '@theme/surfaces';
import strings from './CartSummary.i18n';

/** Props of {@link CartSummary}. */
export interface CartSummaryProps {
    buyableCount: number;
    inStockCount: number;
    allChecked: boolean;
    onToggleAll: () => void;
}

/**
 * The card above the shopping list: how many items need buying, how many the
 * stock covers, and a button that ticks or unticks every item to buy.
 * @param props - Component props, see {@link CartSummaryProps}
 * @returns The summary card
 */
const CartSummary = ({ buyableCount, inStockCount, allChecked, onToggleAll }: CartSummaryProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);

    return (
        <Card style={styles.card}>
            <View style={styles.figures}>
                <View>
                    <Text style={styles.label}>{t('itemsToBuy')}</Text>
                    <Text style={styles.value}>{buyableCount}</Text>
                </View>
                <View style={styles.right}>
                    <Text style={styles.label}>{t('alreadyInStock')}</Text>
                    <Text style={[styles.value, styles.inStock]}>{inStockCount}</Text>
                </View>
            </View>
            {buyableCount > 0 ? (
                <TouchableOpacity
                    style={styles.selectAll}
                    onPress={onToggleAll}
                    activeOpacity={0.7}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: allChecked }}
                    testID="cart-select-all"
                >
                    <CheckCircle checked={allChecked} size="small" />
                    <Text style={styles.selectAllText}>
                        {allChecked ? t('deselectAll') : t('selectAll')}
                    </Text>
                </TouchableOpacity>
            ) : null}
        </Card>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: { gap: 14 },
    figures: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    right: { alignItems: 'flex-end' },
    label: { ...TEXT.label, color: colors.textSecondary },
    value: { ...TEXT.cardTitle, color: colors.text },
    inStock: { color: colors.success },
    selectAll: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        minHeight: MIN_TOUCH_TARGET,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: colors.line,
    },
    selectAllText: { ...TEXT.link, color: colors.text },
});

export default CartSummary;
